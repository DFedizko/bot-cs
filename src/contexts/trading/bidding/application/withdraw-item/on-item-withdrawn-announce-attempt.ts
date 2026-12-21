import type { EventListener } from "@/packages/application/event-listener";
import type { EventBus } from "@/packages/application/event-bus";
import { PurchaseAttemptedEvent } from "@/contexts/shared-kernel/events/purchase-attempted.event";
import { ItemWithdrawnEvent } from "./item-withdrawn.event";

export class OnItemWithdrawnAnnounceAttempt implements EventListener<ItemWithdrawnEvent> {
    constructor(private readonly integrationBus: EventBus) {}

    subscribedTo(): string {
        return ItemWithdrawnEvent.EVENT_NAME;
    }

    on({ payload }: ItemWithdrawnEvent): Promise<void> {
        const attempt = new PurchaseAttemptedEvent({ accountId: payload.accountId, depositId: payload.itemId });
        return this.integrationBus.publish([attempt]);
    }
}
