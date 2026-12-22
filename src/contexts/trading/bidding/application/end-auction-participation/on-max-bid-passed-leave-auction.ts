import type { EventListener } from "@/packages/application/event-listener";
import { MaxBidPassedEvent } from "../place-bid/max-bid-passed.event";
import type { AuctionLeaver } from "./auction.leaver";

export class OnMaxBidPassedLeaveAuction implements EventListener<MaxBidPassedEvent> {
    constructor(private readonly leaver: AuctionLeaver) {}

    subscribedTo(): string {
        return MaxBidPassedEvent.EVENT_NAME;
    }

    async on({ payload: { auctionId, nextBid, maxBid } }: MaxBidPassedEvent): Promise<void> {
        await this.leaver.leave(auctionId, { nextBid, maxBid });
    }
}
