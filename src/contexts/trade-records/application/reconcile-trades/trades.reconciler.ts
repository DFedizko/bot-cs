import type { Logger } from "@/packages/application/logger";
import { TRADE_RECORD_LOG_EVENTS } from "../trade-record.log-events";
import type { Command } from "@/packages/building-blocks/command";
import type { Clock } from "@/packages/application/clock";
import type { FactQueue } from "./fact-queue";
import type { MissingPurchaseFacts } from "./missing-purchase-facts";
import type { MissingSaleFacts } from "./missing-sale-facts";
import type { OverduePurchasesDao } from "./overdue-purchases.dao";
import type { SyncCursorsDao } from "./sync-cursors.dao";
import type { TradeHistory, TradeHistoryGateway } from "./trade-history.gateway";

export type ReconcilePorts = {
    history: TradeHistoryGateway.ReadSince;
    cursors: SyncCursorsDao;
    purchases: MissingPurchaseFacts;
    overdue: OverduePurchasesDao;
    sales: MissingSaleFacts;
    queue: FactQueue;
    clock: Clock;
    logger: Logger;
};

export class TradesReconciler {
    static readonly FACT_SOURCE = "trade_history_reconciled";
    private static readonly MS_PER_DAY = 86_400_000;
    static readonly OVERDUE_AFTER_MS = TradesReconciler.MS_PER_DAY;
    private static readonly FIRST_LOOKBACK_DAYS = 30;
    static readonly FIRST_LOOKBACK_MS = TradesReconciler.FIRST_LOOKBACK_DAYS * TradesReconciler.MS_PER_DAY;

    constructor(private readonly ports: ReconcilePorts) {}

    async reconcile(accountId: number): Promise<void> {
        const since = await this.sinceFor(accountId);
        const history = await this.ports.history.readSince(since);
        const missing = await this.missingFacts(accountId, history);
        missing.forEach((command) => this.ports.queue.enqueue({ eventName: TradesReconciler.FACT_SOURCE, command }));
        await this.ports.queue.whenIdle();
        const now = this.ports.clock.now();
        await this.ports.cursors.save({ accountId, lastSyncedAt: history.syncedUntil, updatedAt: now });
        this.logRun(accountId, since, history, missing.length);
    }

    private logRun(accountId: number, since: number, history: TradeHistory, missingFacts: number): void {
        this.ports.logger.info(TRADE_RECORD_LOG_EVENTS.RECONCILED, {
            accountId,
            since,
            syncedUntil: history.syncedUntil,
            purchasesRead: history.purchases.length,
            creditsRead: history.credits.length,
            missingFacts,
        });
    }

    private async sinceFor(accountId: number): Promise<number> {
        const stoppedAt = await this.ports.cursors.findLastSyncedAt(accountId);
        return stoppedAt ?? this.ports.clock.now() - TradesReconciler.FIRST_LOOKBACK_MS;
    }

    private async missingFacts(accountId: number, { purchases, refunds, credits }: TradeHistory): Promise<Command[]> {
        const { purchases: bought, sales, overdue, clock } = this.ports;
        const overdueIds = await overdue.findOverdue(accountId, clock.now() - TradesReconciler.OVERDUE_AFTER_MS);
        return [
            ...(await this.oneByOne(purchases, (purchase) => bought.of(accountId, purchase))),
            ...(await this.oneByOne(refunds, (refund) => bought.ofRefund(accountId, refund))),
            ...(await this.oneByOne(overdueIds, (purchaseId) => bought.ofOverdue(accountId, purchaseId))),
            ...(await this.oneByOne(credits, (credit) => sales.of(credit))),
        ];
    }

    private oneByOne<T>(items: T[], factsOf: (item: T) => Promise<Command[]>): Promise<Command[]> {
        return items.reduce<Promise<Command[]>>(
            async (previous, item) => [...(await previous), ...(await factsOf(item))],
            Promise.resolve([]),
        );
    }
}
