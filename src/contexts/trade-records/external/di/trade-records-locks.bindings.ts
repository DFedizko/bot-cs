import type { ContainerModuleLoadOptions } from "inversify";
import type { Clock } from "@/packages/application/clock";
import { DATABASE } from "@/packages/external/database/database.identifiers";
import type { DrizzleDatabase } from "@/packages/external/database/drizzle-database";
import { CLOCK } from "@/packages/external/di/packages.identifiers";
import type { Timer } from "@/packages/infrastructure/deferred-command/timer";
import type { FactQueue } from "../../application/reconcile-trades/fact-queue";
import type { TradeLockEndsGateway } from "../../application/reconcile-trades/trade-lock-ends.gateway";
import { TradeLockEndsReconciler } from "../../application/reconcile-trades/trade-lock-ends.reconciler";
import type { TradeLocksDao } from "../../application/trade-locks.dao";
import { TradeLockEndScheduler } from "../../infrastructure/controllers/trade-lock-end.scheduler";
import { TradeReconciliationStartup } from "../../infrastructure/controllers/trade-reconciliation.startup";
import { TradeLockEndsGatewayCsgAdapter } from "../../infrastructure/gateways/trade-lock-ends.gateway.csg-adapter";
import type { CsgTradeHistoryHttp } from "../../infrastructure/http/csgoempire/csg-trade-history.http";
import { TradeRecordLocksDaoDrizzle } from "../daos/trade-record-locks.dao.drizzle";
import {
    PACED_TRADE_HISTORY_HTTP,
    TRADE_LOCK_END_SCHEDULER,
    TRADE_LOCK_ENDS_GATEWAY,
    TRADE_LOCK_ENDS_RECONCILER,
    TRADE_RECONCILIATION_TIMER,
    TRADE_RECORD_COMMAND_QUEUE,
    TRADE_RECORD_LOCKS_DAO,
} from "./trade-records.identifiers";

export const bindTradeLocks = ({ bind }: ContainerModuleLoadOptions): void => {
    bind(TRADE_RECORD_LOCKS_DAO)
        .toResolvedValue((database: DrizzleDatabase) => new TradeRecordLocksDaoDrizzle(database), [DATABASE])
        .inSingletonScope();
    bind(TRADE_LOCK_ENDS_GATEWAY)
        .toResolvedValue(
            (http: CsgTradeHistoryHttp) => new TradeLockEndsGatewayCsgAdapter(http),
            [PACED_TRADE_HISTORY_HTTP],
        )
        .inSingletonScope();
    bind(TRADE_LOCK_ENDS_RECONCILER)
        .toResolvedValue(
            (locks: TradeLocksDao, lockEnds: TradeLockEndsGateway, queue: FactQueue, clock: Clock) =>
                new TradeLockEndsReconciler(locks, lockEnds, queue, clock),
            [TRADE_RECORD_LOCKS_DAO, TRADE_LOCK_ENDS_GATEWAY, TRADE_RECORD_COMMAND_QUEUE, CLOCK],
        )
        .inSingletonScope();
    bind(TRADE_LOCK_END_SCHEDULER)
        .toResolvedValue(
            (locks: TradeLocksDao, queue: FactQueue, clock: Clock, timer: Timer) =>
                new TradeLockEndScheduler(locks, queue, clock, timer, TradeReconciliationStartup.INTERVAL_MS),
            [TRADE_RECORD_LOCKS_DAO, TRADE_RECORD_COMMAND_QUEUE, CLOCK, TRADE_RECONCILIATION_TIMER],
        )
        .inSingletonScope();
};
