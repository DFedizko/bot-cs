import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import type { Clock } from "@/packages/application/clock";
import type { Logger } from "@/packages/application/logger";
import type { ActiveDepositDTO, ActiveDepositsGateway } from "../active-deposits.gateway";
import type { DepositActionsGateway } from "../deposit-actions.gateway";
import type { OwnAccount } from "../own-account";
import type { SaleProgress } from "../sale-progress";
import { AWAITING_SEND_STATUSES } from "../deposit-status";
import { DEPOSIT_ALERT } from "../deposit-alert";
import { CsgUnavailableError } from "../csg-unavailable.error";
import { CsgRateLimitedError } from "../csg-rate-limited.error";
import type { RetryDelay } from "./retry-delay";
import { MarkSaleSentCommand } from "./mark-sale-sent.command";

const FIRST_ATTEMPT = 0;
const UNKNOWN_REASON = "unknown error";

type OfferedDeposit = ActiveDepositDTO & { sentOfferId: string };

export class MarkSaleSentCommandHandler implements CommandHandler<MarkSaleSentCommand> {
    static readonly BACKOFF_MS: readonly number[] = [2_000, 5_000, 15_000, 30_000];

    constructor(
        private readonly ownAccount: OwnAccount,
        private readonly deposits: ActiveDepositsGateway,
        private readonly actions: DepositActionsGateway,
        private readonly progress: SaleProgress,
        private readonly retryDelay: RetryDelay,
        private readonly clock: Clock,
        private readonly logger: Logger,
    ) {}

    subscribedTo(): string {
        return MarkSaleSentCommand.COMMAND_NAME;
    }

    async handle({ accountId, depositId, tradeOfferId }: MarkSaleSentCommand): Promise<void> {
        this.ownAccount.verify(accountId);
        this.progress.recordOfferSent(depositId, tradeOfferId);
        const deposits = await this.deposits.listActive();
        const deposit = deposits.find((candidate) => candidate.depositId === depositId);
        if (!deposit || !AWAITING_SEND_STATUSES.includes(deposit.status)) return this.skip(depositId, deposit);
        if (!this.progress.claimMarking(depositId, tradeOfferId)) return;
        await this.markBeforeDeadline({ ...deposit, sentOfferId: tradeOfferId }, FIRST_ATTEMPT);
    }

    private skip(depositId: number, deposit?: ActiveDepositDTO): void {
        const state = deposit ? `shows it with status ${deposit.status}` : "no longer lists it";
        this.logger.log(`Not marking deposit "${depositId}" as sent: CSGOEmpire ${state}`);
    }

    private async markBeforeDeadline(deposit: OfferedDeposit, attempt: number): Promise<void> {
        if (this.isPastDeadline(deposit)) return this.alertDeadline(deposit);
        try {
            await this.actions.markAsSent(deposit.depositId);
            this.logger.log(`Marked deposit "${deposit.depositId}" as sent`);
        } catch (error: unknown) {
            await this.retryOrGiveUp(deposit, attempt, error);
        }
    }

    private isPastDeadline({ deadline }: ActiveDepositDTO): boolean {
        return deadline !== undefined && this.clock.now() >= deadline;
    }

    private alertDeadline(deposit: ActiveDepositDTO): void {
        this.logger.error(`${DEPOSIT_ALERT} Deposit "${deposit.depositId}" passed its deadline before marked as sent`);
    }

    private async retryOrGiveUp(deposit: OfferedDeposit, attempt: number, error: unknown): Promise<void> {
        const backoff = MarkSaleSentCommandHandler.BACKOFF_MS[attempt];
        if (error instanceof CsgUnavailableError && backoff !== undefined) {
            await this.retryDelay.wait(this.waitFor(error, backoff));
            return this.markBeforeDeadline(deposit, attempt + 1);
        }
        this.progress.releaseMarking(deposit.depositId, deposit.sentOfferId);
        const reason = error instanceof Error ? error.message : UNKNOWN_REASON;
        this.logger.error(`${DEPOSIT_ALERT} Couldn't mark deposit "${deposit.depositId}" as sent: ${reason}`);
    }

    private waitFor(error: CsgUnavailableError, backoff: number): number {
        if (error instanceof CsgRateLimitedError) return Math.max(backoff, CsgRateLimitedError.RETRY_AFTER_MS);
        return backoff;
    }
}
