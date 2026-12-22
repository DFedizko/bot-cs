import type { LogContext } from "@/packages/application/log-context";
import { DEPOSIT_LOG_EVENTS } from "../deposit.log-events";
import type { CommandBus } from "@/packages/application/command-bus";
import type { Logger } from "@/packages/application/logger";
import type { StrategyContext } from "@/packages/application/strategy/strategy-context";
import type { ActiveDepositDTO, ActiveDepositsGateway } from "../active-deposits.gateway";
import { DepositStatusSource, type DepositStatusJournal } from "../deposit-status.journal";
import type { OwnAccount } from "../own-account";
import { ENDED_STATUSES } from "../deposit-status";
import type { DepositStatusChange } from "../track-deposit-update/deposit-status-change";
import type { DepositStepPlanner } from "./deposit-step.planner";
import type { ScheduledTask, Timer } from "./timer";

export class DepositReconciler {
    static readonly INTERVAL_MS = 60_000;
    private static readonly NO_FIELDS = {};
    private readonly nextPasses = new Map<number, ScheduledTask>();
    private readonly passesInFlight = new Set<number>();
    private readonly rerunsAsked = new Set<number>();

    constructor(
        private readonly ownAccount: OwnAccount,
        private readonly deposits: ActiveDepositsGateway,
        private readonly planner: DepositStepPlanner,
        private readonly stepBus: CommandBus,
        private readonly strategy: StrategyContext<DepositStatusChange>,
        private readonly journal: DepositStatusJournal,
        private readonly timer: Timer,
        private readonly logger: Logger,
        private readonly context: LogContext,
    ) {}

    async reconcile(accountId: number): Promise<void> {
        this.ownAccount.verify(accountId);
        if (this.passesInFlight.has(accountId)) return this.askRerun(accountId);
        this.passesInFlight.add(accountId);
        try {
            await this.pass(accountId);
        } finally {
            this.passesInFlight.delete(accountId);
        }
        if (this.rerunsAsked.delete(accountId)) await this.reconcile(accountId);
    }

    private askRerun(accountId: number): void {
        this.rerunsAsked.add(accountId);
    }

    private async pass(accountId: number): Promise<void> {
        this.stop(accountId);
        const deposits = await this.listOrKeepRunning(accountId);
        if (!deposits) return;
        await deposits.reduce(
            (previous, deposit) => previous.then(() => this.runNextStep(accountId, deposit)),
            Promise.resolve(),
        );
        this.scheduleNextPass(accountId, deposits);
    }

    private stop(accountId: number): void {
        this.nextPasses.get(accountId)?.cancel();
        this.nextPasses.delete(accountId);
    }

    private async listOrKeepRunning(accountId: number): Promise<ActiveDepositDTO[] | undefined> {
        try {
            return await this.deposits.listActive();
        } catch (error: unknown) {
            this.logger.warn(DEPOSIT_LOG_EVENTS.RECONCILE_FAILED, { accountId, retrying: true }, error);
            this.keepRunning(accountId);
            return undefined;
        }
    }

    private keepRunning(accountId: number): void {
        this.stop(accountId);
        const nextPass = this.timer.after(DepositReconciler.INTERVAL_MS, () =>
            this.context.restore(DepositReconciler.NO_FIELDS, () =>
                this.context.run({ accountId }, () => this.passSafely(accountId)),
            ),
        );
        this.nextPasses.set(accountId, nextPass);
    }

    private async passSafely(accountId: number): Promise<void> {
        this.nextPasses.delete(accountId);
        try {
            await this.reconcile(accountId);
        } catch (error: unknown) {
            this.logger.error(DEPOSIT_LOG_EVENTS.RECONCILE_FAILED, { accountId }, error);
        }
    }

    private async runNextStep(accountId: number, deposit: ActiveDepositDTO): Promise<void> {
        this.journal.observe(this.observedIn(accountId, deposit), DepositStatusSource.RECONCILER);
        try {
            await this.stepOf(accountId, deposit);
        } catch (error: unknown) {
            this.logger.warn(DEPOSIT_LOG_EVENTS.STEP_FAILED, { accountId, depositId: deposit.depositId }, error);
        }
    }

    private observedIn(accountId: number, deposit: ActiveDepositDTO): DepositStatusChange {
        const { marketHashName: marketName, reportedAt } = deposit;
        return { ...this.changeOf(accountId, deposit), marketName, reportedAt };
    }

    private stepOf(accountId: number, deposit: ActiveDepositDTO): Promise<void> {
        const deliveryStep = this.planner.deliveryStepOf(accountId, deposit);
        if (deliveryStep) return this.stepBus.dispatch(deliveryStep);
        return this.strategy.execute(this.changeOf(accountId, deposit));
    }

    private changeOf(accountId: number, deposit: ActiveDepositDTO): DepositStatusChange {
        const { depositId, status, statusMessage, coinValue } = deposit;
        return { accountId, depositId, status, statusMessage, coinValue, raw: { id: depositId, status } };
    }

    private scheduleNextPass(accountId: number, deposits: ActiveDepositDTO[]): void {
        const anyActive = deposits.some((deposit) => !ENDED_STATUSES.includes(deposit.status));
        if (anyActive) this.keepRunning(accountId);
    }
}
