import { ItemReceivedEvent } from "@/contexts/shared-kernel/events/item-received.event";
import type { CommandBus } from "@/packages/application/command-bus";
import type { EventListener } from "@/packages/application/event-listener";
import { InspectItemCommand } from "./inspect-item.command";

export class OnItemReceivedInspect implements EventListener<ItemReceivedEvent> {
    constructor(private readonly commandBus: CommandBus) {}

    subscribedTo(): string {
        return ItemReceivedEvent.EVENT_NAME;
    }

    async on({ payload }: ItemReceivedEvent): Promise<void> {
        const { accountId, purchaseId, steamOfferId } = payload;
        if (steamOfferId === null) return;
        await this.commandBus.dispatch(new InspectItemCommand({ accountId, purchaseId, steamOfferId }));
    }
}
