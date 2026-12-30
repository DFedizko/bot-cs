import { TRADE_RECORD_ALERT, TRADE_RECORD_LOG_EVENTS } from "../../application/trade-record.log-events";
import type { Logger } from "@/packages/application/logger";
import type { Timer } from "@/packages/infrastructure/deferred-command/timer";
import type { LateCreditsWatcher } from "../../application/alert-late-credits/late-credits.watcher";
import type { ActiveTradesReconciler } from "../../application/reconcile-trades/active-trades.reconciler";
import type { TradesReconciler } from "../../application/reconcile-trades/trades.reconciler";
import type { TradesReconciliation } from "../../application/reconcile-trades/trades-reconciliation";
import type { TradeLockEndScheduler } from "./trade-lock-end.scheduler";

type LogEvent = (typeof TRADE_RECORD_LOG_EVENTS)[keyof typeof TRADE_RECORD_LOG_EVENTS];

export class TradeReconciliationStartup implements TradesReconciliation {
    static readonly INTERVAL_MS = 10 * 60_000;
    static readonly SOON_MS = 60_000;
    private isRunExpected = false;
    private isRunning = false;
    private isAskedAgain = false;

    constructor(
        private readonly reconciler: Pick<TradesReconciler, "reconcile">,
        private readonly activeTrades: Pick<ActiveTradesReconciler, "reconcile">,
        private readonly unlocks: Pick<TradeLockEndScheduler, "schedule">,
        private readonly lateCredits: Pick<LateCreditsWatcher, "check">,
        private readonly timer: Timer,
        private readonly logger: Logger,
    ) {}

    async start(accountId: number): Promise<void> {
        await this.run(accountId);
        this.timer.defer(() => void this.start(accountId), TradeReconciliationStartup.INTERVAL_MS);
    }

    runSoon(accountId: number): void {
        if (this.isRunExpected) return;
        this.isRunExpected = true;
        this.timer.defer(() => this.runExpected(accountId), TradeReconciliationStartup.SOON_MS);
    }

    private runExpected(accountId: number): void {
        this.isRunExpected = false;
        void this.run(accountId);
    }

    private async run(accountId: number): Promise<void> {
        if (this.isRunning) return this.askAgain();
        this.isRunning = true;
        await this.reconcileAll(accountId).finally(() => (this.isRunning = false));
        if (!this.isAskedAgain) return;
        this.isAskedAgain = false;
        await this.run(accountId);
    }

    private askAgain(): void {
        this.isAskedAgain = true;
    }

    private async reconcileAll(accountId: number): Promise<void> {
        await this.scheduleUnlocks(accountId);
        const historyRead = await this.reconcileSafely(accountId);
        await this.activeTrades
            .reconcile(accountId, historyRead)
            .catch((error: unknown) => this.alert(TRADE_RECORD_LOG_EVENTS.ACTIVE_TRADES_FAILED, accountId, error));
        await this.scheduleUnlocks(accountId);
        await this.lateCredits
            .check(accountId, historyRead)
            .catch((error: unknown) => this.alert(TRADE_RECORD_LOG_EVENTS.CREDIT_CHECK_FAILED, accountId, error));
    }

    private scheduleUnlocks(accountId: number): Promise<void> {
        return this.unlocks
            .schedule(accountId)
            .catch((error: unknown) => this.alert(TRADE_RECORD_LOG_EVENTS.UNLOCK_CHECK_FAILED, accountId, error));
    }

    private async reconcileSafely(accountId: number): Promise<boolean> {
        try {
            await this.reconciler.reconcile(accountId);
            return true;
        } catch (error: unknown) {
            this.alert(TRADE_RECORD_LOG_EVENTS.RECONCILE_FAILED, accountId, error);
            return false;
        }
    }

    private alert(event: LogEvent, accountId: number, error: unknown): void {
        this.logger.error(event, { accountId, alert: TRADE_RECORD_ALERT }, error);
    }
}
