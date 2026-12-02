import type { EventListener } from "@/packages/application/event-listener";
import type { CommandBus } from "@/packages/application/command-bus";
import { SaleOfferSentEvent } from "@/contexts/shared-kernel/events/sale-offer-sent.event";
import { MarkSaleSentCommand } from "./mark-sale-sent.command";

export class OnSaleOfferSentMarkSent implements EventListener<SaleOfferSentEvent> {
    constructor(private readonly commandBus: CommandBus) {}

    subscribedTo(): string {
        return SaleOfferSentEvent.EVENT_NAME;
    }

    async on(event: SaleOfferSentEvent): Promise<void> {
        const { accountId, depositId, tradeOfferId } = event.payload;
        await this.commandBus.dispatch(new MarkSaleSentCommand(accountId, depositId, tradeOfferId));
    }
}
