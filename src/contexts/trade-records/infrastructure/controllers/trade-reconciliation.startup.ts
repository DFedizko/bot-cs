import { TRADE_RECORD_ALERT, TRADE_RECORD_LOG_EVENTS } from "../../application/trade-record.log-events";
import type { Logger } from "@/packages/application/logger";
import type { Timer } from "@/packages/infrastructure/deferred-command/timer";
import type { LateCreditsWatcher } from "../../application/alert-late-credits/late-credits.watcher";
import type { TradesReconciler } from "../../application/reconcile-trades/trades.reconciler";

type LogEvent = (typeof TRADE_RECORD_LOG_EVENTS)[keyof typeof TRADE_RECORD_LOG_EVENTS];

export class TradeReconciliationStartup {
    static readonly INTERVAL_MS = 10 * 60_000;

    constructor(
        private readonly reconciler: Pick<TradesReconciler, "reconcile">,
        private readonly lateCredits: Pick<LateCreditsWatcher, "check">,
        private readonly timer: Timer,
        private readonly logger: Logger,
    ) {}

    async start(accountId: number): Promise<void> {
        await this.reconciler
            .reconcile(accountId)
            .catch((error: unknown) => this.alert(TRADE_RECORD_LOG_EVENTS.RECONCILE_FAILED, accountId, error));
        await this.lateCredits
            .check(accountId)
            .catch((error: unknown) => this.alert(TRADE_RECORD_LOG_EVENTS.CREDIT_CHECK_FAILED, accountId, error));
        this.timer.defer(() => void this.start(accountId), TradeReconciliationStartup.INTERVAL_MS);
    }

    private alert(event: LogEvent, accountId: number, error: unknown): void {
        this.logger.error(event, { accountId, alert: TRADE_RECORD_ALERT }, error);
    }
}
