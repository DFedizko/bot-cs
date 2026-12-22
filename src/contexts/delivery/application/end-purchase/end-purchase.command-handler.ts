import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import type { EventBus } from "@/packages/application/event-bus";
import type { Logger } from "@/packages/application/logger";
import { PurchaseEndedEvent } from "@/contexts/shared-kernel/events/purchase-ended.event";
import { DELIVERY_LOG_EVENTS } from "../delivery.log-events";
import { EndPurchaseCommand } from "./end-purchase.command";

export class EndPurchaseCommandHandler implements CommandHandler<EndPurchaseCommand> {
    constructor(
        private readonly eventBus: EventBus,
        private readonly logger: Logger,
    ) {}

    subscribedTo(): string {
        return EndPurchaseCommand.COMMAND_NAME;
    }

    async handle({ purchase, reportedStatus }: EndPurchaseCommand): Promise<void> {
        this.logger.info(DELIVERY_LOG_EVENTS.PURCHASE_ENDED, {
            tradeId: purchase.purchaseId,
            accountId: purchase.accountId,
            depositId: purchase.depositId,
            valueCents: purchase.valueCents,
            outcome: purchase.outcome,
            status: reportedStatus,
        });
        await this.eventBus.publish([new PurchaseEndedEvent(purchase)]);
    }
}
