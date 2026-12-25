import { DELIVERY_ALERT, DELIVERY_LOG_EVENTS } from "../delivery.log-events";
import { ItemReceivedEvent } from "@/contexts/shared-kernel/events/item-received.event";
import { PurchaseOutcome } from "@/contexts/shared-kernel/events/purchase-outcome";
import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import type { EventBus } from "@/packages/application/event-bus";
import type { Logger } from "@/packages/application/logger";
import type { CsgTradesGateway } from "../csg-trades.gateway";
import type { DeliveryRepository } from "../delivery.repository";
import type { Delivery } from "../../domain/delivery/delivery";
import { DeliveryCancelledEvent } from "../../domain/delivery/events/delivery-cancelled.event";
import { TradeId } from "../../domain/delivery/trade-id";
import { MarkDeliveryReceivedCommand } from "./mark-delivery-received.command";

export class MarkDeliveryReceivedCommandHandler implements CommandHandler<MarkDeliveryReceivedCommand> {
    private static readonly UNKNOWN_TRADE_LOCK_END = null;
    private readonly telling = new Set<number>();
    private readonly unanswered = new Set<number>();

    constructor(
        private readonly repository: DeliveryRepository,
        private readonly csgTrades: CsgTradesGateway,
        private readonly eventBus: EventBus,
        private readonly logger: Logger,
    ) {}

    subscribedTo(): string {
        return MarkDeliveryReceivedCommand.COMMAND_NAME;
    }

    async handle(command: MarkDeliveryReceivedCommand): Promise<void> {
        const delivery = await this.repository.getByTradeId(new TradeId(command.tradeId));
        if (!delivery.canBeMarkedReceived() || this.telling.has(command.tradeId))
            return this.logger.debug(DELIVERY_LOG_EVENTS.NOT_MARKED, {
                tradeId: command.tradeId,
                status: delivery.getStatus(),
            });
        this.telling.add(command.tradeId);
        try {
            await this.tellMarket(delivery);
        } finally {
            this.telling.delete(command.tradeId);
        }
    }

    private async tellMarket(delivery: Delivery): Promise<void> {
        const outcome = await this.findEarlierOutcome(delivery);
        if (outcome === PurchaseOutcome.CANCELLED) return this.giveUp(delivery);
        this.unanswered.add(delivery.getTradeId());
        if (!outcome) await this.csgTrades.markAsReceived(delivery.getTradeOfferId());
        this.unanswered.delete(delivery.getTradeId());
        await this.receive(delivery);
    }

    private async findEarlierOutcome(delivery: Delivery): Promise<PurchaseOutcome | undefined> {
        if (!this.unanswered.has(delivery.getTradeId())) return undefined;
        return this.csgTrades.findOutcome(delivery.getTradeId());
    }

    private async giveUp(delivery: Delivery): Promise<void> {
        this.unanswered.delete(delivery.getTradeId());
        delivery.cancelByMarket();
        await this.repository.save(delivery);
        const { tradeId, tradeOfferId, accountId, expectedItem } = delivery.toPrimitives();
        await this.eventBus.publish([
            new DeliveryCancelledEvent(new TradeId(tradeId), { tradeId, tradeOfferId, accountId }),
        ]);
        this.logger.error(DELIVERY_LOG_EVENTS.RECEIPT_NOT_TOLD, {
            tradeId,
            accountId,
            itemName: expectedItem.marketName,
            outcome: PurchaseOutcome.CANCELLED,
            alert: DELIVERY_ALERT,
        });
    }

    private async receive(delivery: Delivery): Promise<void> {
        delivery.markReceived();
        await this.repository.save(delivery);
        await this.eventBus.publish([...delivery.pullDomainEvents(), this.itemReceived(delivery)]);
        this.logger.info(DELIVERY_LOG_EVENTS.RECEIVED, { tradeId: delivery.getTradeId() });
    }

    private itemReceived(delivery: Delivery): ItemReceivedEvent {
        return new ItemReceivedEvent({
            accountId: delivery.getAccountId(),
            purchaseId: delivery.getTradeId(),
            tradeLockEndsAt: MarkDeliveryReceivedCommandHandler.UNKNOWN_TRADE_LOCK_END,
        });
    }
}
