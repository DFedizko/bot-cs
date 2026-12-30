import type { ContainerModuleLoadOptions } from "inversify";
import type { Logger } from "@/packages/application/logger";
import { DATABASE } from "@/packages/external/database/database.identifiers";
import type { DrizzleDatabase } from "@/packages/external/database/drizzle-database";
import { LOGGER } from "@/packages/external/di/packages.identifiers";
import type { ActiveTradesGateway } from "../../application/reconcile-trades/active-trades.gateway";
import { ActiveTradesReconciler } from "../../application/reconcile-trades/active-trades.reconciler";
import type { FactQueue } from "../../application/reconcile-trades/fact-queue";
import { MissedSalesReconciler } from "../../application/reconcile-trades/missed-sales.reconciler";
import { MissingSaleFacts } from "../../application/reconcile-trades/missing-sale-facts";
import type { OpenSalesDao } from "../../application/reconcile-trades/open-sales.dao";
import type { TradeHistoryGateway } from "../../application/reconcile-trades/trade-history.gateway";
import type { TradeLockEndsReconciler } from "../../application/reconcile-trades/trade-lock-ends.reconciler";
import type { TradeRecordRepository } from "../../application/trade-record.repository";
import { ActiveTradesGatewayCsgAdapter } from "../../infrastructure/gateways/active-trades.gateway.csg-adapter";
import type { CsgTradeHistoryHttp } from "../../infrastructure/http/csgoempire/csg-trade-history.http";
import { TradeRecordOpenSalesDaoDrizzle } from "../daos/trade-record-open-sales.dao.drizzle";
import {
    ACTIVE_TRADES_GATEWAY,
    ACTIVE_TRADES_RECONCILER,
    MISSED_SALES_RECONCILER,
    PACED_TRADE_HISTORY_HTTP,
    TRADE_HISTORY_GATEWAY,
    TRADE_LOCK_ENDS_RECONCILER,
    TRADE_RECORD_COMMAND_QUEUE,
    TRADE_RECORD_OPEN_SALES_DAO,
    TRADE_RECORD_REPOSITORY,
} from "./trade-records.identifiers";

type MissedSalesDependencies = [TradeRecordRepository, OpenSalesDao, TradeHistoryGateway, FactQueue, Logger];

const createMissedSales = (
    ...[records, openSales, history, queue, logger]: MissedSalesDependencies
): MissedSalesReconciler =>
    new MissedSalesReconciler(records, openSales, new MissingSaleFacts(records, history, logger), queue);

export const bindActiveTrades = ({ bind }: ContainerModuleLoadOptions): void => {
    bind(TRADE_RECORD_OPEN_SALES_DAO)
        .toResolvedValue((database: DrizzleDatabase) => new TradeRecordOpenSalesDaoDrizzle(database), [DATABASE])
        .inSingletonScope();
    bind(ACTIVE_TRADES_GATEWAY)
        .toResolvedValue(
            (http: CsgTradeHistoryHttp) => new ActiveTradesGatewayCsgAdapter(http),
            [PACED_TRADE_HISTORY_HTTP],
        )
        .inSingletonScope();
    bind(MISSED_SALES_RECONCILER)
        .toResolvedValue(createMissedSales, [
            TRADE_RECORD_REPOSITORY,
            TRADE_RECORD_OPEN_SALES_DAO,
            TRADE_HISTORY_GATEWAY,
            TRADE_RECORD_COMMAND_QUEUE,
            LOGGER,
        ])
        .inSingletonScope();
    bind(ACTIVE_TRADES_RECONCILER)
        .toResolvedValue(
            (trades: ActiveTradesGateway, lockEnds: TradeLockEndsReconciler, missedSales: MissedSalesReconciler) =>
                new ActiveTradesReconciler(trades, lockEnds, missedSales),
            [ACTIVE_TRADES_GATEWAY, TRADE_LOCK_ENDS_RECONCILER, MISSED_SALES_RECONCILER],
        )
        .inSingletonScope();
};
