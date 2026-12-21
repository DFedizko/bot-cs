import type { EventListener } from "@/packages/application/event-listener";
import type { EventBus } from "@/packages/application/event-bus";
import { PurchaseAttemptedEvent } from "@/contexts/shared-kernel/events/purchase-attempted.event";
import { BidPlacedEvent } from "./bid-placed.event";

export class OnBidPlacedAnnounceAttempt implements EventListener<BidPlacedEvent> {
    constructor(private readonly integrationBus: EventBus) {}

    subscribedTo(): string {
        return BidPlacedEvent.EVENT_NAME;
    }

    on({ payload }: BidPlacedEvent): Promise<void> {
        const attempt = new PurchaseAttemptedEvent({
            accountId: payload.accountId,
            depositId: payload.auctionId,
            bidCents: payload.bidValue,
        });
        return this.integrationBus.publish([attempt]);
    }
}
