import { TRADE_TRACKING_LOG_EVENTS } from "../../application/trade-tracking.log-events";
import type { CommandBus } from "@/packages/application/command-bus";
import type { Logger } from "@/packages/application/logger";
import { RenewTradeTrackingCommand } from "../../application/renew-trade-tracking/renew-trade-tracking.command";

export class TradeTrackingStartupController {
    constructor(
        private readonly commandBus: CommandBus,
        private readonly logger: Logger,
    ) {}

    async start(accountId: number): Promise<void> {
        try {
            await this.commandBus.dispatch(new RenewTradeTrackingCommand(accountId));
        } catch (error) {
            this.logger.error(TRADE_TRACKING_LOG_EVENTS.START_FAILED, { accountId }, error);
        }
    }
}
