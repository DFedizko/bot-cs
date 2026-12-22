import { BidRejectedError } from "./bid-rejected.error";

type OutpacedBid = { auctionId: number; bidValue: number; nextBid: number; reason: string; cause?: unknown };

export class OutpacedBidError extends BidRejectedError {
    readonly nextBid: number;

    constructor({ auctionId, bidValue, nextBid, reason, cause }: OutpacedBid) {
        super(auctionId, bidValue, reason, cause);
        this.nextBid = nextBid;
    }
}
