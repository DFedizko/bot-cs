import { DEPOSIT_LOG_EVENTS } from "../deposit.log-events";
import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import type { Logger } from "@/packages/application/logger";
import type { OwnAccount } from "../own-account";
import { DEPOSIT_ALERT } from "../deposit-alert";
import type { DepositFailureNotice } from "./deposit-failure-notice";
import { AlertDepositFailureCommand } from "./alert-deposit-failure.command";

const UNKNOWN_TEXT = "unknown";

export class AlertDepositFailureCommandHandler implements CommandHandler<AlertDepositFailureCommand> {
    constructor(
        private readonly ownAccount: OwnAccount,
        private readonly logger: Logger,
    ) {}

    subscribedTo(): string {
        return AlertDepositFailureCommand.COMMAND_NAME;
    }

    async handle({ accountId, failures }: AlertDepositFailureCommand): Promise<void> {
        this.ownAccount.verify(accountId);
        failures.forEach((failure) => this.alert(failure));
    }

    private alert({ itemId, errorKey = UNKNOWN_TEXT, message = UNKNOWN_TEXT }: DepositFailureNotice): void {
        this.logger.error(DEPOSIT_LOG_EVENTS.FAILED, {
            itemId: itemId ?? UNKNOWN_TEXT,
            errorKey,
            errorMessage: message,
            alert: DEPOSIT_ALERT,
        });
    }
}
