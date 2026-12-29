import { AuctionEndedEvent } from "@/contexts/shared-kernel/events/auction-ended.event";
import { ActivityListener } from "../activity.listener";
import { EndAuctionCommand } from "./end-auction.command";

export class OnAuctionEndedEnd extends ActivityListener<AuctionEndedEvent> {
    subscribedTo(): string {
        return AuctionEndedEvent.EVENT_NAME;
    }

    protected toCommand({ eventId: factKey, payload }: AuctionEndedEvent): EndAuctionCommand {
        return new EndAuctionCommand({
            ...payload,
            factKey,
            itemId: String(payload.itemId),
            priceCents: payload.highestBidCents,
        });
    }
}
