import { IntegrationEvent } from "@/packages/building-blocks/integration-event";

export type AuctionLeader = "us" | "other";

export type AuctionChangedPayload = {
    accountId: number;
    itemId: number;
    at: number;
    itemName: string | null;
    maxCents: number;
    highestBidCents: number;
    leader: AuctionLeader;
    numberOfBids: number | null;
    endsAt: number;
};

export class AuctionChangedEvent extends IntegrationEvent<AuctionChangedPayload> {
    static readonly EVENT_NAME = "auction_changed";

    constructor(payload: AuctionChangedPayload) {
        super({ name: AuctionChangedEvent.EVENT_NAME, payload });
    }
}
