import type { Logger } from "@/packages/application/logger";
import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import type { AccountActivities } from "../account-activities";
import { ACTIVITY_LOG_EVENTS } from "../activity.log-events";
import { RecallTradesCommand } from "./recall-trades.command";
import type { TradeHistory } from "./trade-history";

export class RecallTradesCommandHandler implements CommandHandler<RecallTradesCommand> {
    constructor(
        private readonly activities: AccountActivities,
        private readonly history: TradeHistory,
        private readonly logger: Logger,
    ) {}

    subscribedTo(): string {
        return RecallTradesCommand.COMMAND_NAME;
    }

    async handle({ accountId }: RecallTradesCommand): Promise<void> {
        try {
            const steps = await this.history.listLatest(accountId);
            if (steps.length > 0) this.activities.of(accountId).recallTrades(steps);
        } catch (error: unknown) {
            this.logger.warn(ACTIVITY_LOG_EVENTS.HISTORY_UNAVAILABLE, { accountId }, error);
        }
    }
}
