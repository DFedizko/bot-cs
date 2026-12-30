import type { BidRefusal } from "@/contexts/shared-kernel/events/bid-answered.event";
import type { Logger } from "@/packages/application/logger";
import type { ElapsedMs, Stopwatch } from "@/packages/application/stopwatch";
import { HttpError } from "@/packages/infrastructure/http/errors/http.error";
import type { AuctionDTO, AuctionGateway } from "../../application/place-bid/auction.gateway";
import type { AuctionJournal } from "../../application/auction-journal";
import { BidAlreadyPlacedError } from "../../application/place-bid/bid-already-placed.error";
import { BidPostponedError } from "../../application/place-bid/bid-postponed.error";
import { BidRejectedError } from "../../application/place-bid/bid-rejected.error";
import { BIDDING_LOG_EVENTS } from "../../application/bidding.log-events";

type Attempt = { auctionId: number; bidValue: number; elapsed: ElapsedMs };

export class AuctionGatewayLoggingDecorator implements AuctionGateway {
    constructor(
        readonly gateway: AuctionGateway,
        private readonly logger: Logger,
        private readonly stopwatch: Stopwatch,
        private readonly journal: AuctionJournal,
    ) {}

    getActiveAuctions(): Promise<AuctionDTO[]> {
        return this.gateway.getActiveAuctions();
    }

    async placeBid(auctionId: number, bidValue: number): Promise<AuctionDTO> {
        const attempt = { auctionId, bidValue, elapsed: this.stopwatch.start() };
        const auction = await this.attemptBid(attempt);
        this.notePlaced(attempt, auction);
        return auction;
    }

    private async attemptBid(attempt: Attempt): Promise<AuctionDTO> {
        try {
            return await this.gateway.placeBid(attempt.auctionId, attempt.bidValue);
        } catch (error: unknown) {
            this.noteFailure(attempt, error);
            throw error;
        }
    }

    private notePlaced({ auctionId, bidValue, elapsed }: Attempt, auction: AuctionDTO): void {
        const latencyMs = elapsed();
        const endsAt = this.readableTime(auction.endsAt);
        const { highestBid, bidderId, invoiceId } = auction;
        this.journal.bid({ auctionId, value: bidValue, latencyMs, outcome: "placed", highestBid, bidderId, endsAt });
        this.logger.info(BIDDING_LOG_EVENTS.BID_PLACED, {
            depositId: auctionId,
            invoiceId,
            bidValue,
            latencyMs,
            highestBid,
            bidderId,
            endsAt: endsAt === undefined ? undefined : new Date(endsAt).toISOString(),
        });
    }

    private readableTime(date: Date): number | undefined {
        const time = date.getTime();
        return Number.isNaN(time) ? undefined : time;
    }

    private noteFailure({ auctionId, bidValue, elapsed }: Attempt, error: unknown): void {
        const latencyMs = elapsed();
        const fields = { depositId: auctionId, bidValue, latencyMs, ...this.responseOf(error) };
        if (!(error instanceof BidRejectedError)) {
            this.journal.bid({ auctionId, value: bidValue, latencyMs, outcome: "failed" });
            return this.logger.error(BIDDING_LOG_EVENTS.BID_FAILED, fields, error);
        }
        this.journal.bid({
            auctionId,
            value: bidValue,
            latencyMs,
            outcome: "rejected",
            refusal: this.refusalOf(error),
        });
        const nextBid = error instanceof BidAlreadyPlacedError ? { nextBid: error.nextBid } : {};
        this.logger.warn(BIDDING_LOG_EVENTS.BID_REJECTED, { ...fields, ...nextBid }, error);
    }

    private refusalOf(error: BidRejectedError): BidRefusal {
        if (error instanceof BidAlreadyPlacedError) return "already_placed";
        return error instanceof BidPostponedError ? error.postponeReason : "refused";
    }

    private responseOf(error: unknown) {
        const cause = error instanceof Error ? error.cause : undefined;
        if (!(cause instanceof HttpError)) return {};
        if (!cause.responded) return { networkError: cause.networkCode() };
        return { status: cause.httpStatus, responseBody: cause.responseBody };
    }
}
