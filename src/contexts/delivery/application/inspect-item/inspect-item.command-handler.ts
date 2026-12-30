import { ItemInspectedEvent } from "@/contexts/shared-kernel/events/item-inspected.event";
import type { EventBus } from "@/packages/application/event-bus";
import type { Logger } from "@/packages/application/logger";
import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import { DELIVERY_LOG_EVENTS } from "../delivery.log-events";
import { InspectItemCommand } from "./inspect-item.command";
import type { ItemInspectionGateway } from "./item-inspection.gateway";

export class InspectItemCommandHandler implements CommandHandler<InspectItemCommand> {
    constructor(
        private readonly items: ItemInspectionGateway,
        private readonly eventBus: EventBus,
        private readonly logger: Logger,
    ) {}

    subscribedTo(): string {
        return InspectItemCommand.COMMAND_NAME;
    }

    async handle(command: InspectItemCommand): Promise<void> {
        try {
            await this.inspect(command);
        } catch (error) {
            this.logger.warn(DELIVERY_LOG_EVENTS.INSPECTION_FAILED, { tradeId: command.purchaseId }, error);
        }
    }

    private async inspect({ accountId, purchaseId, steamOfferId }: InspectItemCommand): Promise<void> {
        const inspection = await this.items.inspect(accountId, steamOfferId);
        if (!inspection) return this.logger.debug(DELIVERY_LOG_EVENTS.NOT_INSPECTED, { tradeId: purchaseId });
        await this.eventBus.publish([new ItemInspectedEvent({ accountId, purchaseId, ...inspection })]);
        this.logger.info(DELIVERY_LOG_EVENTS.ITEM_INSPECTED, { tradeId: purchaseId, ...inspection });
    }
}
