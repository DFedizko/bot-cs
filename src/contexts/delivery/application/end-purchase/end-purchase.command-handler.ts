import type { DeliveryRepository } from "../delivery.repository";
import { TradeId } from "../../domain/delivery/trade-id";
import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import type { EventBus } from "@/packages/application/event-bus";
import type { Logger } from "@/packages/application/logger";
import { PurchaseEndedEvent, type PurchaseEndedPayload } from "@/contexts/shared-kernel/events/purchase-ended.event";
import { PurchaseOutcome } from "@/contexts/shared-kernel/events/purchase-outcome";
import { DELIVERY_LOG_EVENTS } from "../delivery.log-events";
import { EndPurchaseCommand } from "./end-purchase.command";

export class EndPurchaseCommandHandler implements CommandHandler<EndPurchaseCommand> {
    constructor(
        private readonly repository: DeliveryRepository,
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
        await this.closeDelivery(purchase);
        await this.eventBus.publish([new PurchaseEndedEvent(purchase)]);
    }

    private async closeDelivery({ purchaseId, outcome }: PurchaseEndedPayload): Promise<void> {
        const delivery = await this.repository.findByTradeId(new TradeId(purchaseId));
        if (!delivery) return;
        if (outcome === PurchaseOutcome.COMPLETED) delivery.completeByMarket();
        else delivery.cancelByMarket();
        await this.repository.save(delivery);
    }
}
