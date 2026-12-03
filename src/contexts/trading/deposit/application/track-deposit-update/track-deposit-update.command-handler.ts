import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import type { Logger } from "@/packages/application/logger";
import type { StrategyContext } from "@/packages/application/strategy/strategy-context";
import type { OwnAccount } from "../own-account";
import type { DepositReconciler } from "../reconcile-deposits/deposit.reconciler";
import type { DepositStatusChange } from "./deposit-status-change";
import { TrackDepositUpdateCommand } from "./track-deposit-update.command";

const UNKNOWN_REASON = "unknown error";

export class TrackDepositUpdateCommandHandler implements CommandHandler<TrackDepositUpdateCommand> {
    constructor(
        private readonly ownAccount: OwnAccount,
        private readonly strategy: StrategyContext<DepositStatusChange>,
        private readonly reconciler: DepositReconciler,
        private readonly logger: Logger,
    ) {}

    subscribedTo(): string {
        return TrackDepositUpdateCommand.COMMAND_NAME;
    }

    async handle({ accountId, changes }: TrackDepositUpdateCommand): Promise<void> {
        this.ownAccount.verify(accountId);
        await Promise.all(changes.map((change) => this.executeSafely(change)));
        await this.wakeReconciler(accountId);
    }

    private async executeSafely(change: DepositStatusChange): Promise<void> {
        try {
            await this.strategy.execute(change);
        } catch (error: unknown) {
            this.logger.log(`Update of deposit "${change.depositId}" failed: ${this.reasonOf(error)}`);
        }
    }

    private reasonOf(error: unknown): string {
        return error instanceof Error ? error.message : UNKNOWN_REASON;
    }

    private async wakeReconciler(accountId: number): Promise<void> {
        try {
            await this.reconciler.reconcile(accountId);
        } catch (error: unknown) {
            this.logger.log(`Couldn't reconcile the deposits of account ${accountId}: ${this.reasonOf(error)}`);
        }
    }
}
