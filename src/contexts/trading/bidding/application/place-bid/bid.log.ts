import type { Logger } from "@/packages/application/logger";
import type { Account } from "../../domain/account/account";
import { RefusalVerdict } from "../../domain/bid-attempt/refusal-verdict";
import { BIDDING_LOG_EVENTS } from "../bidding.log-events";
import type { OutpacedBidError } from "./outpaced-bid.error";
import type { PlaceBidCommand } from "./place-bid.command";

export type Bid = Pick<PlaceBidCommand, "auctionId" | "accountId" | "bidValue" | "maxBid">;

type RefusalJudgement = { verdict: RefusalVerdict; maxBid?: number; availableBalance: number };

const STOP = "stop";

export class BidLog {
    constructor(private readonly logger: Logger) {}

    outpaced(bid: Bid, refusal: OutpacedBidError, judgement: RefusalJudgement): void {
        const { nextBid, answer } = refusal;
        const fields = { ...this.describe(bid), nextBid, ...this.decisionOf(judgement), ...answer };
        this.logger.warn(BIDDING_LOG_EVENTS.BID_REJECTED, fields, refusal);
    }

    unaffordable(bid: Bid, account: Account): void {
        const availableBalance = account.getAvailableAmount();
        this.logger.warn(BIDDING_LOG_EVENTS.BID_UNAFFORDABLE, { ...this.describe(bid), availableBalance });
    }

    confirmed(bid: Bid): void {
        this.logger.info(BIDDING_LOG_EVENTS.BID_CONFIRMED, this.describe(bid));
    }

    unconfirmed(bid: Bid, error: unknown): void {
        this.logger.error(BIDDING_LOG_EVENTS.BID_UNCONFIRMED, this.describe(bid), error);
    }

    notPlaced(bid: Bid, error: unknown): void {
        this.logger.warn(BIDDING_LOG_EVENTS.BID_NOT_PLACED, this.describe(bid), error);
    }

    joined(bid: Bid, maxBid: number): void {
        this.logger.info(BIDDING_LOG_EVENTS.AUCTION_JOINED, { ...this.describe(bid), maxBid });
    }

    participationUnsaved(bid: Bid, error: unknown): void {
        this.logger.error(BIDDING_LOG_EVENTS.PARTICIPATION_UNSAVED, this.describe(bid), error);
    }

    private decisionOf({ verdict, maxBid, availableBalance }: RefusalJudgement) {
        if (verdict === RefusalVerdict.BID_AGAIN) return { maxBid, decision: verdict };
        const isUnaffordable = verdict === RefusalVerdict.UNAFFORDABLE;
        return { maxBid, decision: STOP, stopReason: verdict, ...(isUnaffordable && { availableBalance }) };
    }

    private describe({ auctionId, bidValue }: Bid) {
        return { depositId: auctionId, bidValue };
    }
}
