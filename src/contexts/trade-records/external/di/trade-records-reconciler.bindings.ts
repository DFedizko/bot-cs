import type { ContainerModuleLoadOptions } from "inversify";
import type { HttpClient } from "@/packages/infrastructure/http/http-client";
import { CSGOEMPIRE_HTTP_CLIENT } from "@/contexts/trading/shared/external/di/trading-shared.identifiers";
import type { Timer } from "@/packages/infrastructure/deferred-command/timer";
import type { CsgTradeHistoryHttp } from "../../infrastructure/http/csgoempire/csg-trade-history.http";
import { CsgTradeHistoryHttpRateLimited } from "../../infrastructure/http/csgoempire/csg-trade-history.http.rate-limited";
import { TradeHistoryGatewayCsgAdapter } from "../../infrastructure/gateways/trade-history.gateway.csg-adapter";
import { CsgTradeHistoryHttpAdapter } from "../http/csgoempire/csg-trade-history.http.adapter";
import type { DrizzleDatabase } from "@/packages/external/database/drizzle-database";
import { DATABASE } from "@/packages/external/database/database.identifiers";
import type { Clock } from "@/packages/application/clock";
import type { Logger } from "@/packages/application/logger";
import { ASYNC_EVENT_LISTENER, CLOCK, LOGGER } from "@/packages/external/di/packages.identifiers";
import type { TradeRecordRepository } from "../../application/trade-record.repository";
import type { TradeHistoryGateway } from "../../application/reconcile-trades/trade-history.gateway";
import type { OverduePurchasesDao } from "../../application/reconcile-trades/overdue-purchases.dao";
import { TradeRecordOverduePurchasesDaoDrizzle } from "../daos/trade-record-overdue-purchases.dao.drizzle";
import type { FailedPurchasesDao } from "../../application/reconcile-trades/failed-purchases.dao";
import type { SyncCursorsDao } from "../../application/reconcile-trades/sync-cursors.dao";
import type { FactQueue } from "../../application/reconcile-trades/fact-queue";
import { MissingPurchaseFacts } from "../../application/reconcile-trades/missing-purchase-facts";
import { InvoicesLog } from "../../application/reconcile-trades/invoices.log";
import { UnknownInvoicesAlarm } from "../../application/reconcile-trades/unknown-invoices.alarm";
import { MissingSaleFacts } from "../../application/reconcile-trades/missing-sale-facts";
import type { LateCreditsWatcher } from "../../application/alert-late-credits/late-credits.watcher";
import { OnMarketConnectionChangedReconcile } from "../../application/reconcile-trades/on-market-connection-changed-reconcile";
import { TradesReconciler } from "../../application/reconcile-trades/trades.reconciler";
import { TradeRecordSyncCursorsDaoDrizzle } from "../daos/trade-record-sync-cursors.dao.drizzle";
import { TimerTimeoutAdapter } from "@/packages/external/scheduling/timer.timeout-adapter";
import { TradeRecordFailedPurchasesDaoDrizzle } from "../daos/trade-record-failed-purchases.dao.drizzle";
import { CsgTradeHistoryHttpPaced } from "../../infrastructure/http/csgoempire/csg-trade-history.http.paced";
import type { ActiveTradesReconciler } from "../../application/reconcile-trades/active-trades.reconciler";
import type { TradeLockEndScheduler } from "../../infrastructure/controllers/trade-lock-end.scheduler";
import { bindActiveTrades } from "./trade-records-active-trades.bindings";
import { bindTradeLocks } from "./trade-records-locks.bindings";
import { TradeReconciliationStartup } from "../../infrastructure/controllers/trade-reconciliation.startup";
import {
    ACTIVE_TRADES_RECONCILER,
    LATE_CREDITS_WATCHER,
    ON_CONNECTION_CHANGED_RECONCILE,
    PACED_TRADE_HISTORY_HTTP,
    TRADE_LOCK_END_SCHEDULER,
    TRADE_HISTORY_PACE_TIMER,
    TRADE_RECORD_FAILED_PURCHASES_DAO,
    TRADE_RECORD_OVERDUE_DAO,
    TRADE_RECONCILIATION_STARTUP,
    TRADE_RECONCILIATION_TIMER,
    TRADES_RECONCILER,
    TRADE_RECORD_COMMAND_QUEUE,
    TRADE_RECORD_REPOSITORY,
    TRADE_RECORD_SYNC_CURSORS_DAO,
    CSG_TRADE_HISTORY_HTTP,
    TRADE_HISTORY_GATEWAY,
} from "./trade-records.identifiers";

type ReconcilerDependencies = [
    TradeHistoryGateway,
    SyncCursorsDao,
    TradeRecordRepository,
    FactQueue,
    Clock,
    Logger,
    FailedPurchasesDao,
    OverduePurchasesDao,
];

const createReconciler = (
    ...[history, cursors, records, queue, clock, logger, failedPurchases, overdue]: ReconcilerDependencies
): TradesReconciler =>
    new TradesReconciler({
        history,
        cursors,
        purchases: new MissingPurchaseFacts(records, failedPurchases, history),
        overdue,
        sales: new MissingSaleFacts(records, history, logger),
        invoices: new InvoicesLog(records, logger),
        unknownInvoices: new UnknownInvoicesAlarm(records, logger),
        queue,
        clock,
        logger,
    });

export const bindTradeRecordReconciler = (options: ContainerModuleLoadOptions): void => {
    bindTradeHistory(options);
    bindTradeLocks(options);
    bindActiveTrades(options);
    const { bind } = options;
    bind(TRADE_RECORD_SYNC_CURSORS_DAO)
        .toResolvedValue((database: DrizzleDatabase) => new TradeRecordSyncCursorsDaoDrizzle(database), [DATABASE])
        .inSingletonScope();
    bind(TRADE_RECORD_FAILED_PURCHASES_DAO)
        .toResolvedValue((database: DrizzleDatabase) => new TradeRecordFailedPurchasesDaoDrizzle(database), [DATABASE])
        .inSingletonScope();
    bind(TRADE_RECORD_OVERDUE_DAO)
        .toResolvedValue((database: DrizzleDatabase) => new TradeRecordOverduePurchasesDaoDrizzle(database), [DATABASE])
        .inSingletonScope();
    bind(TRADES_RECONCILER)
        .toResolvedValue(createReconciler, [
            TRADE_HISTORY_GATEWAY,
            TRADE_RECORD_SYNC_CURSORS_DAO,
            TRADE_RECORD_REPOSITORY,
            TRADE_RECORD_COMMAND_QUEUE,
            CLOCK,
            LOGGER,
            TRADE_RECORD_FAILED_PURCHASES_DAO,
            TRADE_RECORD_OVERDUE_DAO,
        ])
        .inSingletonScope();
    bind(TRADE_RECONCILIATION_TIMER)
        .toResolvedValue(() => new TimerTimeoutAdapter())
        .inSingletonScope();
    bind(TRADE_RECONCILIATION_STARTUP)
        .toResolvedValue(
            (
                reconciler: TradesReconciler,
                activeTrades: ActiveTradesReconciler,
                unlocks: TradeLockEndScheduler,
                lateCredits: LateCreditsWatcher,
                timer: Timer,
                logger: Logger,
            ) => new TradeReconciliationStartup(reconciler, activeTrades, unlocks, lateCredits, timer, logger),
            [
                TRADES_RECONCILER,
                ACTIVE_TRADES_RECONCILER,
                TRADE_LOCK_END_SCHEDULER,
                LATE_CREDITS_WATCHER,
                TRADE_RECONCILIATION_TIMER,
                LOGGER,
            ],
        )
        .inSingletonScope();
    bind(ON_CONNECTION_CHANGED_RECONCILE)
        .toResolvedValue(
            (reconciliation: TradeReconciliationStartup) => new OnMarketConnectionChangedReconcile(reconciliation),
            [TRADE_RECONCILIATION_STARTUP],
        )
        .inSingletonScope();
    bind(ASYNC_EVENT_LISTENER).toService(ON_CONNECTION_CHANGED_RECONCILE);
};

const bindTradeHistory = ({ bind }: ContainerModuleLoadOptions): void => {
    bind(CSG_TRADE_HISTORY_HTTP)
        .toResolvedValue((client: HttpClient) => new CsgTradeHistoryHttpAdapter(client), [CSGOEMPIRE_HTTP_CLIENT])
        .inSingletonScope();
    bind(TRADE_HISTORY_PACE_TIMER)
        .toResolvedValue(() => new TimerTimeoutAdapter())
        .inSingletonScope();
    bind(PACED_TRADE_HISTORY_HTTP)
        .toResolvedValue(
            (http: CsgTradeHistoryHttp, clock: Clock, pace: Timer) =>
                new CsgTradeHistoryHttpPaced(new CsgTradeHistoryHttpRateLimited(http, clock), pace),
            [CSG_TRADE_HISTORY_HTTP, CLOCK, TRADE_HISTORY_PACE_TIMER],
        )
        .inSingletonScope();
    bind(TRADE_HISTORY_GATEWAY)
        .toResolvedValue(
            (http: CsgTradeHistoryHttp, logger: Logger) => new TradeHistoryGatewayCsgAdapter(http, logger),
            [PACED_TRADE_HISTORY_HTTP, LOGGER],
        )
        .inSingletonScope();
};
