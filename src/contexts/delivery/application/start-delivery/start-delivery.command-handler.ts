import { DELIVERY_LOG_EVENTS } from "../delivery.log-events";
import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import type { EventBus } from "@/packages/application/event-bus";
import type { Logger } from "@/packages/application/logger";
import type { Event } from "@/packages/building-blocks/event";
import { PurchaseConfirmedEvent } from "@/contexts/shared-kernel/events/purchase-confirmed.event";
import { Delivery } from "../../domain/delivery/delivery";
import { TradeId } from "../../domain/delivery/trade-id";
import type { DeliveryRepository } from "../delivery.repository";
import { StartDeliveryCommand } from "./start-delivery.command";

export class StartDeliveryCommandHandler implements CommandHandler<StartDeliveryCommand> {
    constructor(
        private readonly repository: DeliveryRepository,
        private readonly eventBus: EventBus,
        private readonly logger: Logger,
    ) {}

    subscribedTo(): string {
        return StartDeliveryCommand.COMMAND_NAME;
    }

    async handle(command: StartDeliveryCommand): Promise<void> {
        if (await this.repository.findByTradeId(new TradeId(command.tradeId)))
            return this.logger.info(DELIVERY_LOG_EVENTS.ALREADY_STARTED, { tradeId: command.tradeId });
        const delivery = this.startDelivery(command);
        await this.repository.save(delivery);
        await this.eventBus.publish([...delivery.pullDomainEvents(), ...this.confirmPurchase(command)]);
        this.logger.info(DELIVERY_LOG_EVENTS.STARTED, {
            tradeId: command.tradeId,
            accountId: command.accountId,
            itemName: command.marketName,
        });
    }

    private confirmPurchase({ accountId, tradeId, marketName, purchase }: StartDeliveryCommand): Event<unknown>[] {
        if (!purchase) return [];
        return [
            new PurchaseConfirmedEvent({ accountId, purchaseId: tradeId, marketHashName: marketName, ...purchase }),
        ];
    }

    private startDelivery(command: StartDeliveryCommand): Delivery {
        return Delivery.start({
            tradeId: command.tradeId,
            tradeOfferId: command.tradeOfferId,
            accountId: command.accountId,
            expectedItem: { assetId: command.assetId, marketName: command.marketName, appId: command.appId },
            sellerSteamId: command.sellerSteamId,
        });
    }
}
