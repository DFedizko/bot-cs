import type { CommandBus } from "@/packages/application/command-bus";
import type { EventListener } from "@/packages/application/event-listener";
import { SaleOfferSentEvent } from "@/contexts/shared-kernel/events/sale-offer-sent.event";
import { FollowSaleOfferCommand } from "./follow-sale-offer.command";

export class OnSaleOfferSentFollow implements EventListener<SaleOfferSentEvent> {
    constructor(private readonly commandBus: CommandBus) {}

    subscribedTo(): string {
        return SaleOfferSentEvent.EVENT_NAME;
    }

    on(event: SaleOfferSentEvent): Promise<void> {
        return this.commandBus.dispatch(new FollowSaleOfferCommand({ ...event.payload }));
    }
}
