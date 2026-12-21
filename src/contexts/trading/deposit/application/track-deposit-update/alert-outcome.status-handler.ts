import { DEPOSIT_LOG_EVENTS } from "../deposit.log-events";
import type { StrategyHandler } from "@/packages/application/strategy/strategy-handler";
import type { Logger } from "@/packages/application/logger";
import type { SaleProgress } from "../sale-progress";
import { DEPOSIT_ALERT } from "../deposit-alert";
import type { DepositStatusChange } from "./deposit-status-change";

const UNKNOWN_STATUS_MESSAGE = "unknown";

export class AlertOutcomeStatusHandler implements StrategyHandler<DepositStatusChange> {
    constructor(
        private readonly progress: SaleProgress,
        private readonly logger: Logger,
    ) {}

    async handle({ accountId, depositId, status, statusMessage }: DepositStatusChange): Promise<void> {
        if (!this.progress.claimAlert(`${depositId}:status:${status}`)) return;
        this.logger.error(DEPOSIT_LOG_EVENTS.OUTCOME_ALERT, {
            accountId,
            depositId,
            status,
            statusMessage: statusMessage ?? UNKNOWN_STATUS_MESSAGE,
            alert: DEPOSIT_ALERT,
        });
    }
}
