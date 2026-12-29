import { IntegrationEvent } from "@/packages/building-blocks/integration-event";

export type BidAnswer = "placed" | "refused" | "unanswered";
export type BidRefusal = "already_placed" | "blocked" | "locked" | "low_balance" | "refused";

export type BidAnsweredPayload = {
    accountId: number;
    itemId: number;
    at: number;
    outcome: BidAnswer;
    priceCents: number;
    isCounterBid: boolean;
    respondedInMs: number | null;
    refusal: BidRefusal | null;
    availableCents: number | null;
    endsAt: number | null;
};

export class BidAnsweredEvent extends IntegrationEvent<BidAnsweredPayload> {
    static readonly EVENT_NAME = "bid_answered";

    constructor(payload: BidAnsweredPayload) {
        super({ name: BidAnsweredEvent.EVENT_NAME, payload });
    }
}
