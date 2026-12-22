import type { DeliveryJournal } from "../delivery-journal";
import { DELIVERY_LOG_EVENTS } from "../delivery.log-events";
import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import type { Logger } from "@/packages/application/logger";
import type { DeliveryRepository } from "../delivery.repository";
import type { DeliveryTrackers } from "../delivery-trackers";
import { TradeId } from "../../domain/delivery/trade-id";
import { TrackDeliveryCommand } from "./track-delivery.command";

export class TrackDeliveryCommandHandler implements CommandHandler<TrackDeliveryCommand> {
    constructor(
        private readonly repository: DeliveryRepository,
        private readonly trackers: DeliveryTrackers,
        private readonly logger: Logger,
        private readonly journal: DeliveryJournal,
    ) {}

    subscribedTo(): string {
        return TrackDeliveryCommand.COMMAND_NAME;
    }

    async handle(command: TrackDeliveryCommand): Promise<void> {
        const delivery = await this.repository.getByTradeId(new TradeId(command.tradeId));
        if (!delivery.isAwaitingOffer())
            return this.logger.info(DELIVERY_LOG_EVENTS.NOT_TRACKED, {
                tradeId: command.tradeId,
                status: delivery.getStatus(),
            });
        const tradeId = delivery.getTradeId();
        const accountId = delivery.getAccountId();
        const { sentAt, expiresAt } = command;
        const itemName = delivery.getExpectedItem().toPrimitives().marketName;
        if (!this.trackers.track({ tradeId, accountId, itemName, sentAt, expiresAt })) return;
        this.journal.started(tradeId);
        this.logger.info(DELIVERY_LOG_EVENTS.TRACKING, {
            tradeId,
            accountId,
            deadline: expiresAt === undefined ? undefined : new Date(expiresAt).toISOString(),
        });
    }
}
