import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import type { Logger } from "@/packages/application/logger";
import type { OwnAccount } from "../own-account";
import type { SaleProgress } from "../sale-progress";
import { ALERT_STATUSES } from "../deposit-status";
import { DEPOSIT_ALERT } from "../deposit-alert";
import { AlertDepositOutcomeCommand } from "./alert-deposit-outcome.command";

export class AlertDepositOutcomeCommandHandler implements CommandHandler<AlertDepositOutcomeCommand> {
    constructor(
        private readonly ownAccount: OwnAccount,
        private readonly progress: SaleProgress,
        private readonly logger: Logger,
    ) {}

    subscribedTo(): string {
        return AlertDepositOutcomeCommand.COMMAND_NAME;
    }

    async handle({ accountId, depositId, status, statusMessage }: AlertDepositOutcomeCommand): Promise<void> {
        this.ownAccount.verify(accountId);
        if (!ALERT_STATUSES.includes(status)) return;
        if (!this.progress.claimAlert(`${depositId}:status:${status}`)) return;
        this.logger.error(`${DEPOSIT_ALERT} Deposit "${depositId}" of account ${accountId} is "${statusMessage}"`);
    }
}
