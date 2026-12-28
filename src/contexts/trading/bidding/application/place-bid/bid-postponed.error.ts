import { BidRejectedError } from "./bid-rejected.error";
import type { PostponeReason } from "./bid-retries";

export class BidPostponedError extends BidRejectedError {
    constructor(
        auctionId: number,
        bidValue: number,
        readonly postponeReason: PostponeReason,
        reason: string,
        cause?: unknown,
    ) {
        super(auctionId, bidValue, reason, cause);
    }
}
