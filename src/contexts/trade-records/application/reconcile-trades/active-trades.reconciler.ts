import type { ActiveTradesGateway } from "./active-trades.gateway";
import type { MissedSalesReconciler } from "./missed-sales.reconciler";
import type { TradeLockEndsReconciler } from "./trade-lock-ends.reconciler";

export class ActiveTradesReconciler {
    constructor(
        private readonly trades: ActiveTradesGateway,
        private readonly lockEnds: TradeLockEndsReconciler,
        private readonly missedSales: MissedSalesReconciler,
    ) {}

    async reconcile(accountId: number, historyRead: boolean): Promise<void> {
        const active = await this.trades.read();
        await this.lockEnds.reconcile(accountId, active.lockEnds);
        if (historyRead) await this.missedSales.reconcile(accountId, active.sales);
    }
}
