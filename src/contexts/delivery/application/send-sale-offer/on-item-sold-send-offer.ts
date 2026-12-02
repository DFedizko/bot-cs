import type { CommandBus } from "@/packages/application/command-bus";
import type { EventListener } from "@/packages/application/event-listener";
import { ItemSoldEvent } from "@/contexts/shared-kernel/events/item-sold.event";
import { SendSaleOfferCommand } from "./send-sale-offer.command";

export class OnItemSoldSendOffer implements EventListener<ItemSoldEvent> {
    constructor(private readonly commandBus: CommandBus) {}

    subscribedTo(): string {
        return ItemSoldEvent.EVENT_NAME;
    }

    on(event: ItemSoldEvent): Promise<void> {
        return this.commandBus.dispatch(new SendSaleOfferCommand({ ...event.payload }));
    }
}
