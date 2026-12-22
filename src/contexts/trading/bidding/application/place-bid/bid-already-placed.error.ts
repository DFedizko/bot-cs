import { BidRejectedError } from "./bid-rejected.error";

export class BidAlreadyPlacedError extends BidRejectedError {
    constructor(
        auctionId: number,
        bidValue: number,
        readonly nextBid: number,
        reason: string,
        cause?: unknown,
    ) {
        super(auctionId, bidValue, reason, cause);
    }
}
