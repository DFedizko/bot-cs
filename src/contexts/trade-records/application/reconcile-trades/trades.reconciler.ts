import type { Logger } from "@/packages/application/logger";
import { TRADE_RECORD_LOG_EVENTS } from "../trade-record.log-events";
import type { Command } from "@/packages/building-blocks/command";
import type { Clock } from "@/packages/application/clock";
import type { FactQueue } from "./fact-queue";
import type { MissingPurchaseFacts } from "./missing-purchase-facts";
import type { HistoryReading, MissingSaleFacts } from "./missing-sale-facts";
import type { OverduePurchasesDao } from "./overdue-purchases.dao";
import type { UnknownInvoicesAlarm } from "./unknown-invoices.alarm";
import type { SyncCursorsDao } from "./sync-cursors.dao";
import type { TradeHistory, TradeHistoryGateway } from "./trade-history.gateway";

export type ReconcilePorts = {
    history: TradeHistoryGateway.ReadSince;
    cursors: SyncCursorsDao;
    purchases: MissingPurchaseFacts;
    overdue: OverduePurchasesDao;
    sales: MissingSaleFacts;
    unknownInvoices: UnknownInvoicesAlarm;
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
        const readAt = this.ports.clock.now();
        const cursor = await this.ports.cursors.find(accountId);
        const since = cursor?.lastSyncedAt ?? readAt - TradesReconciler.FIRST_LOOKBACK_MS;
        const history = await this.ports.history.readSince(since);
        await this.ports.unknownInvoices.raise(accountId, history.unknownInvoices);
        const missing = await this.missingFacts(accountId, history, { readAt, previousReadAt: cursor?.readAt });
        missing.forEach((command) => this.ports.queue.enqueue({ eventName: TradesReconciler.FACT_SOURCE, command }));
        await this.ports.queue.whenIdle();
        await this.ports.cursors.save({ accountId, lastSyncedAt: history.syncedUntil, readAt });
        this.logRun(accountId, since, history, missing.length);
    }

    private logRun(accountId: number, since: number, history: TradeHistory, missingFacts: number): void {
        this.ports.logger.info(TRADE_RECORD_LOG_EVENTS.RECONCILED, {
            accountId,
            since,
            syncedUntil: history.syncedUntil,
            purchasesRead: history.purchases.length,
            reversalsRead: history.refunds.filter(({ reversed }) => reversed).length,
            creditsRead: history.credits.length,
            missingFacts,
        });
    }

    private async missingFacts(
        accountId: number,
        { purchases, refunds, credits }: TradeHistory,
        reading: HistoryReading,
    ): Promise<Command[]> {
        const { purchases: bought, sales, overdue, clock } = this.ports;
        const overdueIds = await overdue.findOverdue(accountId, clock.now() - TradesReconciler.OVERDUE_AFTER_MS);
        return [
            ...(await this.oneByOne(purchases, (purchase) => bought.of(accountId, purchase))),
            ...(await this.oneByOne(refunds, (refund) => bought.ofRefund(accountId, refund))),
            ...(await this.oneByOne(overdueIds, (purchaseId) => bought.ofOverdue(accountId, purchaseId))),
            ...(await this.oneByOne(credits, (credit) => sales.of(credit, reading))),
        ];
    }

    private oneByOne<T>(items: T[], factsOf: (item: T) => Promise<Command[]>): Promise<Command[]> {
        return items.reduce<Promise<Command[]>>(
            async (previous, item) => [...(await previous), ...(await factsOf(item))],
            Promise.resolve([]),
        );
    }
}
