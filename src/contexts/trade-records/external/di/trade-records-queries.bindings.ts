import type { ContainerModuleLoadOptions } from "inversify";
import { QUERY_HANDLER } from "@/packages/external/di/packages.identifiers";
import { DATABASE } from "@/packages/external/database/database.identifiers";
import type { UpcasterRegistry } from "@/packages/infrastructure/event-sourcing/upcaster-registry";
import type { DrizzleDatabase } from "@/packages/external/database/drizzle-database";
import type { CatalogLookup } from "@/contexts/catalog";
import { CATALOG_LOOKUP } from "@/contexts/catalog/external/di/catalog.identifiers";
import type { TradeRecordsDao } from "../../application/list-trade-records/trade-records.dao";
import type { CatalogDetailsGateway } from "../../application/list-trade-records/catalog-details.gateway";
import { CurrencyConverter } from "@/contexts/shared-kernel/domain/currency-converter";
import { TradeRecordAmountsConverter } from "../../application/list-trade-records/trade-record-amounts.converter";
import { CoinCentsConverter } from "../../application/coin-cents.converter";
import { CatalogDetailsGatewayAdapter } from "../../infrastructure/gateways/catalog-details.gateway.adapter";
import { ListTradeRecordsQueryHandler } from "../../application/list-trade-records/list-trade-records.query-handler";
import { TradeRecordsDaoDrizzle } from "../daos/trade-records.dao.drizzle";
import type { TradeRecordDetailDao } from "../../application/get-trade-record/trade-record-detail.dao";
import { GetTradeRecordQueryHandler } from "../../application/get-trade-record/get-trade-record.query-handler";
import { TradeRecordDetailDaoDrizzle } from "../daos/trade-record-detail.dao.drizzle";
import { TradeStepsReaderDrizzle } from "../daos/trade-steps.reader.drizzle";
import {
    COIN_CENTS_CONVERTER,
    GET_TRADE_RECORD_HANDLER,
    LIST_TRADE_RECORDS_HANDLER,
    TRADE_RECORD_CATALOG,
    TRADE_RECORD_DETAIL_DAO,
    TRADE_RECORD_UPCASTERS,
    TRADE_RECORDS_DAO,
    TRADE_STEPS_READER,
} from "./trade-records.identifiers";

const QUERY_HANDLERS = [LIST_TRADE_RECORDS_HANDLER, GET_TRADE_RECORD_HANDLER];

export const bindTradeRecordQueries = ({ bind }: ContainerModuleLoadOptions): void => {
    bind(TRADE_RECORDS_DAO)
        .toResolvedValue((database: DrizzleDatabase) => new TradeRecordsDaoDrizzle(database), [DATABASE])
        .inSingletonScope();
    bind(TRADE_STEPS_READER)
        .toResolvedValue((database: DrizzleDatabase) => new TradeStepsReaderDrizzle(database), [DATABASE])
        .inSingletonScope();
    bind(TRADE_RECORD_CATALOG)
        .toResolvedValue((lookup: CatalogLookup) => new CatalogDetailsGatewayAdapter(lookup), [CATALOG_LOOKUP])
        .inSingletonScope();
    bind(COIN_CENTS_CONVERTER).toConstantValue(new CoinCentsConverter(new CurrencyConverter()));
    bind(LIST_TRADE_RECORDS_HANDLER)
        .toResolvedValue(
            (dao: TradeRecordsDao, catalog: CatalogDetailsGateway, coinCents: CoinCentsConverter) =>
                new ListTradeRecordsQueryHandler(dao, catalog, new TradeRecordAmountsConverter(coinCents)),
            [TRADE_RECORDS_DAO, TRADE_RECORD_CATALOG, COIN_CENTS_CONVERTER],
        )
        .inSingletonScope();
    bind(TRADE_RECORD_DETAIL_DAO)
        .toResolvedValue(
            (database: DrizzleDatabase, upcasters: UpcasterRegistry) =>
                new TradeRecordDetailDaoDrizzle(database, upcasters),
            [DATABASE, TRADE_RECORD_UPCASTERS],
        )
        .inSingletonScope();
    bind(GET_TRADE_RECORD_HANDLER)
        .toResolvedValue((dao: TradeRecordDetailDao) => new GetTradeRecordQueryHandler(dao), [TRADE_RECORD_DETAIL_DAO])
        .inSingletonScope();
    QUERY_HANDLERS.forEach((handler) => bind(QUERY_HANDLER).toService(handler));
};
