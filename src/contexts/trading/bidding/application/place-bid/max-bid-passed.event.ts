import { ApplicationEvent } from "@/packages/building-blocks/application-event";

type MaxBidPassedPayload = { auctionId: number; accountId: number; nextBid: number; maxBid: number };

export class MaxBidPassedEvent extends ApplicationEvent<MaxBidPassedPayload> {
    static readonly EVENT_NAME = "max_bid_passed";

    constructor(payload: MaxBidPassedPayload) {
        super({ name: MaxBidPassedEvent.EVENT_NAME, payload });
    }
}
