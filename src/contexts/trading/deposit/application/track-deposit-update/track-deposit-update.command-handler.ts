import { DEPOSIT_LOG_EVENTS } from "../deposit.log-events";
import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import type { Logger } from "@/packages/application/logger";
import type { StrategyContext } from "@/packages/application/strategy/strategy-context";
import { DepositStatusSource, type DepositStatusJournal } from "../deposit-status.journal";
import type { OwnAccount } from "../own-account";
import type { DepositReconciler } from "../reconcile-deposits/deposit.reconciler";
import type { DepositStatusChange } from "./deposit-status-change";
import { TrackDepositUpdateCommand } from "./track-deposit-update.command";

export class TrackDepositUpdateCommandHandler implements CommandHandler<TrackDepositUpdateCommand> {
    constructor(
        private readonly ownAccount: OwnAccount,
        private readonly strategy: StrategyContext<DepositStatusChange>,
        private readonly reconciler: DepositReconciler,
        private readonly journal: DepositStatusJournal,
        private readonly logger: Logger,
    ) {}

    subscribedTo(): string {
        return TrackDepositUpdateCommand.COMMAND_NAME;
    }

    async handle({ accountId, changes }: TrackDepositUpdateCommand): Promise<void> {
        this.ownAccount.verify(accountId);
        changes.forEach((change) => this.journal.observe(change, DepositStatusSource.LIVE));
        await Promise.all(changes.map((change) => this.executeSafely(change)));
        await this.wakeReconciler(accountId);
    }

    private async executeSafely(change: DepositStatusChange): Promise<void> {
        try {
            await this.strategy.execute(change);
        } catch (error: unknown) {
            this.logger.warn(DEPOSIT_LOG_EVENTS.UPDATE_FAILED, { depositId: change.depositId }, error);
        }
    }

    private async wakeReconciler(accountId: number): Promise<void> {
        try {
            await this.reconciler.reconcile(accountId);
        } catch (error: unknown) {
            this.logger.warn(DEPOSIT_LOG_EVENTS.RECONCILE_FAILED, { accountId }, error);
        }
    }
}
