import { DeliveryProgressedEvent, type DeliveryStep } from "@/contexts/shared-kernel/events/delivery-progressed.event";
import type { EventBus } from "@/packages/application/event-bus";
import type { EventListener } from "@/packages/application/event-listener";
import type { Event } from "@/packages/building-blocks/event";
import type { DeliveryIdentity } from "../../domain/delivery/events/delivery-identity";

export class OnDeliveryChangedAnnounceProgress implements EventListener<Event<DeliveryIdentity>> {
    constructor(
        private readonly eventName: string,
        private readonly step: DeliveryStep,
        private readonly integrationBus: EventBus,
    ) {}

    subscribedTo(): string {
        return this.eventName;
    }

    on({ payload, ocurredAt }: Event<DeliveryIdentity>): Promise<void> {
        const { accountId, tradeId: purchaseId } = payload;
        const progress = { accountId, purchaseId, step: this.step, at: ocurredAt.getTime() };
        return this.integrationBus.publish([new DeliveryProgressedEvent(progress)]);
    }
}
