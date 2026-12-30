import type { Logger } from "@/packages/application/logger";
import { TRADE_RECORD_LOG_EVENTS } from "../trade-record.log-events";
import type { Command } from "@/packages/building-blocks/command";
import type { Clock } from "@/packages/application/clock";
import type { FactQueue } from "./fact-queue";
import type { InvoicesLog } from "./invoices.log";
import type { MissingPurchaseFacts } from "./missing-purchase-facts";
import type { HistoryReading, MissingSaleFacts, SaleFindings } from "./missing-sale-facts";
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
    invoices: InvoicesLog;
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
        await this.ports.invoices.note(accountId, history.invoices);
        await this.ports.unknownInvoices.raise(accountId, history.unknownInvoices);
        const purchaseFacts = await this.purchaseFactsIn(accountId, history);
        const sales = await this.saleFindingsIn(history, { readAt, previousReadAt: cursor?.readAt });
        const missing = [...purchaseFacts, ...sales.flatMap(({ commands }) => commands)];
        missing.forEach((command) => this.ports.queue.enqueue({ eventName: TradesReconciler.FACT_SOURCE, command }));
        await this.ports.queue.whenIdle(TradesReconciler.FACT_SOURCE);
        const syncedUntil = this.syncedUntil(history, sales);
        await this.ports.cursors.save({ accountId, lastSyncedAt: syncedUntil, readAt });
        this.logRun(accountId, since, { ...history, syncedUntil }, missing.length);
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

    private async purchaseFactsIn(accountId: number, { purchases, refunds }: TradeHistory): Promise<Command[]> {
        const { purchases: bought, overdue, clock } = this.ports;
        const overdueIds = await overdue.findOverdue(accountId, clock.now() - TradesReconciler.OVERDUE_AFTER_MS);
        const facts = [
            ...(await this.oneByOne(purchases, (purchase) => bought.of(accountId, purchase))),
            ...(await this.oneByOne(refunds, (refund) => bought.ofRefund(accountId, refund))),
            ...(await this.oneByOne(overdueIds, (purchaseId) => bought.ofOverdue(accountId, purchaseId))),
        ];
        return facts.flat();
    }

    private saleFindingsIn({ credits }: TradeHistory, reading: HistoryReading): Promise<SaleFindings[]> {
        return this.oneByOne(credits, (credit) => this.ports.sales.of(credit, reading));
    }

    private syncedUntil(history: TradeHistory, sales: SaleFindings[]): number {
        const awaited = sales.flatMap(({ awaitedCreditAt }) => awaitedCreditAt ?? []);
        return Math.min(history.syncedUntil, ...awaited);
    }

    private oneByOne<T, R>(items: T[], findingOf: (item: T) => Promise<R>): Promise<R[]> {
        return items.reduce<Promise<R[]>>(
            async (previous, item) => [...(await previous), await findingOf(item)],
            Promise.resolve([]),
        );
    }
}
