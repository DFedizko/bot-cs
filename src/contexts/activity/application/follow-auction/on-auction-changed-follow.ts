import { AuctionChangedEvent } from "@/contexts/shared-kernel/events/auction-changed.event";
import { ActivityListener } from "../activity.listener";
import { FollowAuctionCommand } from "./follow-auction.command";

export class OnAuctionChangedFollow extends ActivityListener<AuctionChangedEvent> {
    subscribedTo(): string {
        return AuctionChangedEvent.EVENT_NAME;
    }

    protected toCommand({ eventId: factKey, payload }: AuctionChangedEvent): FollowAuctionCommand {
        return new FollowAuctionCommand({ ...payload, factKey, itemId: String(payload.itemId) });
    }
}
