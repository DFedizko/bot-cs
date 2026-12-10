import type { ContainerModuleLoadOptions } from "inversify";
import { QUERY_HANDLER } from "@/packages/external/di/packages.identifiers";
import { DATABASE } from "@/packages/external/database/database.identifiers";
import type { DrizzleDatabase } from "@/packages/external/database/drizzle-database";
import type { TradeRecordsDao } from "../../application/list-trade-records/trade-records.dao";
import { ListTradeRecordsQueryHandler } from "../../application/list-trade-records/list-trade-records.query-handler";
import { TradeRecordsDaoDrizzle } from "../daos/trade-records.dao.drizzle";
import { LIST_TRADE_RECORDS_HANDLER, TRADE_RECORDS_DAO } from "./trade-records.identifiers";

export const bindTradeRecordQueries = ({ bind }: ContainerModuleLoadOptions): void => {
    bind(TRADE_RECORDS_DAO)
        .toResolvedValue((database: DrizzleDatabase) => new TradeRecordsDaoDrizzle(database), [DATABASE])
        .inSingletonScope();
    bind(LIST_TRADE_RECORDS_HANDLER)
        .toResolvedValue((dao: TradeRecordsDao) => new ListTradeRecordsQueryHandler(dao), [TRADE_RECORDS_DAO])
        .inSingletonScope();
    bind(QUERY_HANDLER).toService(LIST_TRADE_RECORDS_HANDLER);
};
