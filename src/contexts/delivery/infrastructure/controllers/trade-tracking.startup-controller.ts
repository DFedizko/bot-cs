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
            const reason = error instanceof Error ? error.message : String(error);
            this.logger.error(`Could not start the trade tracking renewal of account "${accountId}": ${reason}`);
        }
    }
}
