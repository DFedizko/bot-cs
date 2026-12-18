import type { ContainerModuleLoadOptions } from "inversify";
import { DATABASE } from "@/packages/external/database/database.identifiers";
import type { DrizzleDatabase } from "@/packages/external/database/drizzle-database";
import { TradesPerformanceDaoDrizzle } from "../daos/trades-performance.dao.drizzle";
import { TRADES_PERFORMANCE_DAO } from "./trade-records-dashboard.identifiers";

export const bindTradeRecordsDashboard = ({ bind }: ContainerModuleLoadOptions): void => {
    bind(TRADES_PERFORMANCE_DAO)
        .toResolvedValue((database: DrizzleDatabase) => new TradesPerformanceDaoDrizzle(database), [DATABASE])
        .inSingletonScope();
};
