import { TRADE_RECORD_ALERT, TRADE_RECORD_LOG_EVENTS } from "../../application/trade-record.log-events";
import type { Logger } from "@/packages/application/logger";
import type { Timer } from "@/packages/infrastructure/deferred-command/timer";
import type { TradesReconciler } from "../../application/reconcile-trades/trades.reconciler";

export class TradeReconciliationStartup {
    static readonly INTERVAL_MS = 10 * 60_000;

    constructor(
        private readonly reconciler: Pick<TradesReconciler, "reconcile">,
        private readonly timer: Timer,
        private readonly logger: Logger,
    ) {}

    async start(accountId: number): Promise<void> {
        try {
            await this.reconciler.reconcile(accountId);
        } catch (error: unknown) {
            this.alert(accountId, error);
        }
        this.timer.defer(() => void this.start(accountId), TradeReconciliationStartup.INTERVAL_MS);
    }

    private alert(accountId: number, error: unknown): void {
        this.logger.error(TRADE_RECORD_LOG_EVENTS.RECONCILE_FAILED, { accountId, alert: TRADE_RECORD_ALERT }, error);
    }
}
