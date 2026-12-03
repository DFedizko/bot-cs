import type { StrategyHandler } from "@/packages/application/strategy/strategy-handler";
import type { Logger } from "@/packages/application/logger";
import type { SaleProgress } from "../sale-progress";
import { DEPOSIT_ALERT } from "../deposit-alert";
import type { DepositStatusChange } from "./deposit-status-change";

const TRADE_URL_TOKEN = /token=[^&"\\]+/g;
const REDACTED_TOKEN = "token=<redacted>";

export class UnknownStatusHandler implements StrategyHandler<DepositStatusChange> {
    constructor(
        private readonly progress: SaleProgress,
        private readonly logger: Logger,
    ) {}

    async handle({ depositId, status, raw }: DepositStatusChange): Promise<void> {
        if (status === undefined) return;
        if (!this.progress.claimAlert(`${depositId}:unknown:${status}`)) return;
        const redacted = JSON.stringify(raw).replace(TRADE_URL_TOKEN, REDACTED_TOKEN);
        this.logger.error(`${DEPOSIT_ALERT} Deposit "${depositId}" has unknown status ${status}: ${redacted}`);
    }
}
