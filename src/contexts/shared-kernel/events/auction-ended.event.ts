import { IntegrationEvent } from "@/packages/building-blocks/integration-event";

export type AuctionOutcome = "won" | "lost" | "left" | "not_joined";

export type AuctionEndedPayload = {
    accountId: number;
    itemId: number;
    at: number;
    outcome: AuctionOutcome;
    highestBidCents: number | null;
    maxCents: number;
};

export class AuctionEndedEvent extends IntegrationEvent<AuctionEndedPayload> {
    static readonly EVENT_NAME = "auction_ended";

    constructor(payload: AuctionEndedPayload) {
        super({ name: AuctionEndedEvent.EVENT_NAME, payload });
    }
}
