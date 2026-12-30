import type { AuctionDTO, AuctionGateway } from "@/contexts/trading/bidding/application/place-bid/auction.gateway";
import type { ActiveAuction } from "@/contexts/trading/bidding/infrastructure/http/csgoempire/get-active-auctions";
import type { CsgoempireAuctionHttp } from "../http/csgoempire/csgoempire-auction.http";
import type { PlaceBid, PlaceBidAlreadyPlaced, PlaceBidLockTimeout } from "../http/csgoempire/place-bid";
import { BidRejectedError } from "../../application/place-bid/bid-rejected.error";
import { BidAlreadyPlacedError } from "../../application/place-bid/bid-already-placed.error";
import { BidPostponedError } from "../../application/place-bid/bid-postponed.error";
import { PostponeReason } from "../../application/place-bid/bid-retries";
import { BidOutcomeUnknownError } from "../../application/place-bid/bid-outcome-unknown.error";
import { HttpError } from "@/packages/infrastructure/http/errors/http.error";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";

const MS_PER_SECOND = 1000;

const BID_ALREADY_PLACED: PlaceBidAlreadyPlaced["data"]["error_key"] = "bid_already_placed";
const LOCK_TIMEOUT: PlaceBidLockTimeout["message_localized"]["key"] = "lock_timeout_exception";
const UNKNOWN_REASON = "unknown error";
const BID_REFUSAL_STATUSES: readonly HttpStatus[] = [HttpStatus.BAD_REQUEST, HttpStatus.TOO_MANY_REQUESTS];

export class AuctionGatewayCsgoempireAdapter implements AuctionGateway {
    constructor(private readonly csgoempireAuctionHttp: CsgoempireAuctionHttp) {}

    async getActiveAuctions(): Promise<AuctionDTO[]> {
        const activeAuctions = await this.csgoempireAuctionHttp.getActiveAuctions();
        return this.mapToDto(activeAuctions.active_auctions);
    }

    async placeBid(auctionId: number, bidValue: number): Promise<AuctionDTO> {
        const { auction_data, invoice } = await this.requestBid(auctionId, bidValue);
        const [auction] = this.mapToDto([auction_data]);
        return { ...auction, invoiceId: invoice?.id };
    }

    private async requestBid(auctionId: number, bidValue: number): Promise<PlaceBid.Response> {
        try {
            return await this.csgoempireAuctionHttp.placeBid({ deposit_id: auctionId.toString(), bid_value: bidValue });
        } catch (error: unknown) {
            throw this.classifyBidError(error, auctionId, bidValue);
        }
    }

    private classifyBidError(error: unknown, auctionId: number, bidValue: number): Error {
        const reason = error instanceof Error ? error.message : UNKNOWN_REASON;
        if (!this.isRefusedRequest(error)) return new BidOutcomeUnknownError(auctionId, bidValue, reason, error);
        const postponeReason = this.readPostponeReason(error);
        if (postponeReason) return new BidPostponedError(auctionId, bidValue, postponeReason, reason, error);
        const nextBid = this.readNextBid(error);
        if (nextBid === undefined || nextBid <= bidValue)
            return new BidRejectedError(auctionId, bidValue, reason, error);
        return new BidAlreadyPlacedError(auctionId, bidValue, nextBid, reason, error);
    }

    private isRefusedRequest(error: unknown): error is HttpError {
        return error instanceof HttpError && BID_REFUSAL_STATUSES.includes(error.httpStatus);
    }

    private readPostponeReason({ httpStatus, responseBody }: HttpError): PostponeReason | undefined {
        if (httpStatus === HttpStatus.TOO_MANY_REQUESTS) return PostponeReason.BLOCKED;
        const { message_localized } = (responseBody ?? {}) as Partial<PlaceBidLockTimeout>;
        return message_localized?.key === LOCK_TIMEOUT ? PostponeReason.LOCKED : undefined;
    }

    private readNextBid({ httpStatus, responseBody }: HttpError): number | undefined {
        if (httpStatus !== HttpStatus.BAD_REQUEST) return undefined;
        const { data } = (responseBody ?? {}) as Partial<PlaceBidAlreadyPlaced>;
        if (data?.error_key !== BID_ALREADY_PLACED) return undefined;
        return Number.isSafeInteger(data.next_bid) ? data.next_bid : undefined;
    }

    private mapToDto(
        activeAuctions: (Pick<
            ActiveAuction,
            | "id"
            | "above_recommended_price"
            | "auction_ends_at"
            | "auction_highest_bid"
            | "auction_number_of_bids"
            | "auction_highest_bidder"
        > &
            Partial<Pick<ActiveAuction, "market_name">>)[],
    ): AuctionDTO[] {
        return activeAuctions.map((auction) => ({
            id: auction.id,
            itemName: auction.market_name,
            bidderId: auction.auction_highest_bidder,
            aboveRecommendedPercentage: String(auction.above_recommended_price),
            endsAt: new Date(auction.auction_ends_at * MS_PER_SECOND),
            highestBid: auction.auction_highest_bid,
            numberOfBids: auction.auction_number_of_bids,
        }));
    }
}
