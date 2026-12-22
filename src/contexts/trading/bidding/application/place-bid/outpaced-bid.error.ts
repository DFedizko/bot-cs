import { BidRejectedError } from "./bid-rejected.error";

export type RefusalAnswer = { latencyMs: number; status?: number; responseBody?: unknown };

type OutpacedBid = {
    auctionId: number;
    bidValue: number;
    nextBid: number;
    reason: string;
    cause?: unknown;
    answer?: RefusalAnswer;
};

export class OutpacedBidError extends BidRejectedError {
    readonly nextBid: number;
    readonly #refused: OutpacedBid;

    constructor(refused: OutpacedBid) {
        super(refused.auctionId, refused.bidValue, refused.reason, refused.cause);
        this.nextBid = refused.nextBid;
        this.#refused = refused;
    }

    get answer(): RefusalAnswer | undefined {
        return this.#refused.answer;
    }

    withAnswer(answer: RefusalAnswer): OutpacedBidError {
        return new OutpacedBidError({ ...this.#refused, answer });
    }
}
