import type { ContainerModuleLoadOptions } from "inversify";
import type { HttpClient } from "@/packages/infrastructure/http/http-client";
import { CSGOEMPIRE_HTTP_CLIENT } from "@/contexts/trading/shared/external/di/trading-shared.identifiers";
import { RetryPolicy } from "@/packages/infrastructure/deferred-command/retry-policy";
import type { Timer } from "@/packages/infrastructure/deferred-command/timer";
import type { CsgTradeHistoryHttp } from "../../infrastructure/http/csgoempire/csg-trade-history.http";
import { CsgTradeHistoryHttpRateLimited } from "../../infrastructure/http/csgoempire/csg-trade-history.http.rate-limited";
import { RecommendedPriceTranslator } from "../../infrastructure/http/csgoempire/recommended-price.translator";
import { TradeHistoryGatewayCsgAdapter } from "../../infrastructure/gateways/trade-history.gateway.csg-adapter";
import { CsgTradeHistoryHttpAdapter } from "../http/csgoempire/csg-trade-history.http.adapter";
import type { DrizzleDatabase } from "@/packages/external/database/drizzle-database";
import { DATABASE } from "@/packages/external/database/database.identifiers";
import type { Clock } from "@/packages/application/clock";
import type { Logger } from "@/packages/application/logger";
import { CLOCK, LOGGER } from "@/packages/external/di/packages.identifiers";
import type { TradeRecordRepository } from "../../application/trade-record.repository";
import type { TradeHistoryGateway } from "../../application/reconcile-trades/trade-history.gateway";
import type { FailedPurchasesDao } from "../../application/reconcile-trades/failed-purchases.dao";
import type { SyncCursorsDao } from "../../application/reconcile-trades/sync-cursors.dao";
import type { FactQueue } from "../../application/reconcile-trades/fact-queue";
import { MissingPurchaseFacts } from "../../application/reconcile-trades/missing-purchase-facts";
import { MissingSaleFacts } from "../../application/reconcile-trades/missing-sale-facts";
import { TradesReconciler } from "../../application/reconcile-trades/trades.reconciler";
import { TradeRecordSyncCursorsDaoDrizzle } from "../daos/trade-record-sync-cursors.dao.drizzle";
import { TimerTimeoutAdapter } from "@/packages/external/scheduling/timer.timeout-adapter";
import { TradeRecordFailedPurchasesDaoDrizzle } from "../daos/trade-record-failed-purchases.dao.drizzle";
import { CsgTradeHistoryHttpPaced } from "../../infrastructure/http/csgoempire/csg-trade-history.http.paced";
import { TradeReconciliationStartup } from "../../infrastructure/controllers/trade-reconciliation.startup";
import {
    TRADE_HISTORY_PACE_TIMER,
    TRADE_RECORD_FAILED_PURCHASES_DAO,
    TRADE_RECONCILIATION_STARTUP,
    TRADE_RECONCILIATION_TIMER,
    TRADES_RECONCILER,
    TRADE_RECORD_COMMAND_QUEUE,
    TRADE_RECORD_REPOSITORY,
    TRADE_RECORD_SYNC_CURSORS_DAO,
    CSG_TRADE_HISTORY_HTTP,
    TRADE_HISTORY_BACKOFF,
    TRADE_HISTORY_GATEWAY,
    TRADE_RECORD_TIMER,
} from "./trade-records.identifiers";

const RATE_LIMIT_ATTEMPTS = 5;
const RATE_LIMIT_FIRST_WAIT_MS = 1_000;

type ReconcilerDependencies = [
    TradeHistoryGateway,
    SyncCursorsDao,
    TradeRecordRepository,
    FactQueue,
    Clock,
    Logger,
    FailedPurchasesDao,
];

const createReconciler = (
    ...[history, cursors, records, queue, clock, logger, failedPurchases]: ReconcilerDependencies
): TradesReconciler =>
    new TradesReconciler({
        history,
        cursors,
        purchases: new MissingPurchaseFacts(records, failedPurchases),
        sales: new MissingSaleFacts(records, history, logger),
        queue,
        clock,
    });

export const bindTradeRecordReconciler = (options: ContainerModuleLoadOptions): void => {
    bindTradeHistory(options);
    const { bind } = options;
    bind(TRADE_RECORD_SYNC_CURSORS_DAO)
        .toResolvedValue((database: DrizzleDatabase) => new TradeRecordSyncCursorsDaoDrizzle(database), [DATABASE])
        .inSingletonScope();
    bind(TRADE_RECORD_FAILED_PURCHASES_DAO)
        .toResolvedValue((database: DrizzleDatabase) => new TradeRecordFailedPurchasesDaoDrizzle(database), [DATABASE])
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
        ])
        .inSingletonScope();
    bind(TRADE_RECONCILIATION_TIMER)
        .toResolvedValue(() => new TimerTimeoutAdapter())
        .inSingletonScope();
    bind(TRADE_RECONCILIATION_STARTUP)
        .toResolvedValue(
            (reconciler: TradesReconciler, timer: Timer, logger: Logger) =>
                new TradeReconciliationStartup(reconciler, timer, logger),
            [TRADES_RECONCILER, TRADE_RECONCILIATION_TIMER, LOGGER],
        )
        .inSingletonScope();
};

const bindTradeHistory = ({ bind }: ContainerModuleLoadOptions): void => {
    bind(CSG_TRADE_HISTORY_HTTP)
        .toResolvedValue((client: HttpClient) => new CsgTradeHistoryHttpAdapter(client), [CSGOEMPIRE_HTTP_CLIENT])
        .inSingletonScope();
    bind(TRADE_HISTORY_BACKOFF).toConstantValue(new RetryPolicy(RATE_LIMIT_ATTEMPTS, RATE_LIMIT_FIRST_WAIT_MS));
    bind(TRADE_HISTORY_PACE_TIMER)
        .toResolvedValue(() => new TimerTimeoutAdapter())
        .inSingletonScope();
    bind(TRADE_HISTORY_GATEWAY)
        .toResolvedValue(
            (http: CsgTradeHistoryHttp, backoff: RetryPolicy, timer: Timer, pace: Timer, logger: Logger) =>
                new TradeHistoryGatewayCsgAdapter(
                    new CsgTradeHistoryHttpRateLimited(new CsgTradeHistoryHttpPaced(http, pace), backoff, timer),
                    new RecommendedPriceTranslator(),
                    logger,
                ),
            [CSG_TRADE_HISTORY_HTTP, TRADE_HISTORY_BACKOFF, TRADE_RECORD_TIMER, TRADE_HISTORY_PACE_TIMER, LOGGER],
        )
        .inSingletonScope();
};
