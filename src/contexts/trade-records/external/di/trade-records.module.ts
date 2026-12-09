import { ContainerModule, type ContainerModuleLoadOptions } from "inversify";
import type { Clock } from "@/packages/application/clock";
import { CLOCK } from "@/packages/external/di/packages.identifiers";
import { DATABASE } from "@/packages/external/database/database.identifiers";
import type { DrizzleDatabase } from "@/packages/external/database/drizzle-database";
import type { TradeRecordEventsDao } from "../../infrastructure/daos/trade-record-events.dao";
import type { TradeRecordsProjectionDao } from "../../infrastructure/daos/trade-records-projection.dao";
import { UpcasterRegistry } from "../../infrastructure/persistence/upcasting/upcaster-registry";
import type { EventUpcaster } from "../../infrastructure/persistence/upcasting/event-upcaster";
import { TradeRecordEventMapper } from "../../infrastructure/persistence/trade-record-event.mapper";
import { TradeRecordsProjectionRebuilder } from "../../infrastructure/projections/trade-records.projection-rebuilder";
import { TradeRecordRepositoryDaoImpl } from "../../infrastructure/repositories/trade-record.repository.dao-impl";
import { TradeRecordEventsDaoDrizzle } from "../daos/trade-record-events.dao.drizzle";
import { TradeRecordsProjectionDaoDrizzle } from "../daos/trade-records-projection.dao.drizzle";
import {
    TRADE_RECORD_EVENT_MAPPER,
    TRADE_RECORD_EVENTS_DAO,
    TRADE_RECORD_REPOSITORY,
    TRADE_RECORD_UPCASTERS,
    TRADE_RECORDS_PROJECTION_DAO,
    TRADE_RECORDS_REBUILDER,
} from "./trade-records.identifiers";

const NO_UPCASTERS_YET: readonly EventUpcaster[] = [];

export class TradeRecordsModule extends ContainerModule {
    constructor() {
        super((options) => TradeRecordsModule.bindAll(options));
    }

    private static bindAll(options: ContainerModuleLoadOptions): void {
        TradeRecordsModule.bindPersistence(options);
    }

    private static bindPersistence({ bind }: ContainerModuleLoadOptions): void {
        bind(TRADE_RECORD_EVENTS_DAO)
            .toResolvedValue((database: DrizzleDatabase) => new TradeRecordEventsDaoDrizzle(database), [DATABASE])
            .inSingletonScope();
        bind(TRADE_RECORDS_PROJECTION_DAO)
            .toResolvedValue((database: DrizzleDatabase) => new TradeRecordsProjectionDaoDrizzle(database), [DATABASE])
            .inSingletonScope();
        bind(TRADE_RECORD_UPCASTERS)
            .toResolvedValue(() => new UpcasterRegistry(NO_UPCASTERS_YET))
            .inSingletonScope();
        bind(TRADE_RECORD_EVENT_MAPPER)
            .toResolvedValue(
                (upcasters: UpcasterRegistry) => new TradeRecordEventMapper(upcasters),
                [TRADE_RECORD_UPCASTERS],
            )
            .inSingletonScope();
        bind(TRADE_RECORD_REPOSITORY)
            .toResolvedValue(
                (
                    events: TradeRecordEventsDao,
                    projection: TradeRecordsProjectionDao,
                    mapper: TradeRecordEventMapper,
                    clock: Clock,
                ) => new TradeRecordRepositoryDaoImpl(events, projection, mapper, clock),
                [TRADE_RECORD_EVENTS_DAO, TRADE_RECORDS_PROJECTION_DAO, TRADE_RECORD_EVENT_MAPPER, CLOCK],
            )
            .inSingletonScope();
        bind(TRADE_RECORDS_REBUILDER)
            .toResolvedValue(
                (events: TradeRecordEventsDao, projection: TradeRecordsProjectionDao, mapper: TradeRecordEventMapper) =>
                    new TradeRecordsProjectionRebuilder(events, projection, mapper),
                [TRADE_RECORD_EVENTS_DAO, TRADE_RECORDS_PROJECTION_DAO, TRADE_RECORD_EVENT_MAPPER],
            )
            .inSingletonScope();
    }
}
