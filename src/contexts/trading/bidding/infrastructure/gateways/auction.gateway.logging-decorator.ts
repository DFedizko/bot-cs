import type { Logger } from "@/packages/application/logger";
import type { ElapsedMs, Stopwatch } from "@/packages/application/stopwatch";
import { HttpError } from "@/packages/infrastructure/http/errors/http.error";
import type { AuctionDTO, AuctionGateway } from "../../application/place-bid/auction.gateway";
import type { AuctionJournal } from "../../application/auction-journal";
import { BidRejectedError } from "../../application/place-bid/bid-rejected.error";
import { OutpacedBidError } from "../../application/place-bid/outpaced-bid.error";
import { BIDDING_LOG_EVENTS } from "../../application/bidding.log-events";

const STOP = "stop";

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
            throw this.noteFailure(attempt, error);
        }
    }

    private notePlaced({ auctionId, bidValue, elapsed }: Attempt, auction: AuctionDTO): void {
        const latencyMs = elapsed();
        const endsAt = this.readableTime(auction.endsAt);
        const { highestBid, bidderId } = auction;
        this.journal.bid({ auctionId, value: bidValue, latencyMs, outcome: "placed", highestBid, bidderId, endsAt });
        this.logger.info(BIDDING_LOG_EVENTS.BID_PLACED, {
            depositId: auctionId,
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

    private noteFailure({ auctionId, bidValue, elapsed }: Attempt, error: unknown): unknown {
        const latencyMs = elapsed();
        const answer = { latencyMs, ...this.responseOf(error) };
        const fields = { depositId: auctionId, bidValue, ...answer };
        if (!(error instanceof BidRejectedError)) {
            this.journal.bid({ auctionId, value: bidValue, latencyMs, outcome: "failed" });
            this.logger.error(BIDDING_LOG_EVENTS.BID_FAILED, fields, error);
            return error;
        }
        this.journal.bid({ auctionId, value: bidValue, latencyMs, outcome: "rejected" });
        if (error instanceof OutpacedBidError) return error.withAnswer(answer);
        this.logger.warn(BIDDING_LOG_EVENTS.BID_REJECTED, { ...fields, decision: STOP }, error);
        return error;
    }

    private responseOf(error: unknown) {
        const cause = error instanceof Error ? error.cause : undefined;
        if (!(cause instanceof HttpError)) return {};
        if (!cause.responded) return { networkError: cause.networkCode() };
        return { status: cause.httpStatus, responseBody: cause.responseBody };
    }
}
