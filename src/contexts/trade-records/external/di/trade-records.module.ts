import { ContainerModule, type ContainerModuleLoadOptions } from "inversify";
import type { Clock } from "@/packages/application/clock";
import type { CommandBus } from "@/packages/application/command-bus";
import type { Logger } from "@/packages/application/logger";
import { CLOCK, COMMAND_BUS, LOG_CONTEXT, LOGGER } from "@/packages/external/di/packages.identifiers";
import type { LogContext } from "@/packages/application/log-context";
import { DATABASE } from "@/packages/external/database/database.identifiers";
import type { DrizzleDatabase } from "@/packages/external/database/drizzle-database";
import type { TradeRecordEventsDao } from "../../infrastructure/daos/trade-record-events.dao";
import { TradeRecordEventsDaoLoggingDecorator } from "../../infrastructure/daos/trade-record-events.dao.logging-decorator";
import type { TradeRecordsProjectionDao } from "../../infrastructure/daos/trade-records-projection.dao";
import { UpcasterRegistry } from "@/packages/infrastructure/event-sourcing/upcaster-registry";
import type { EventUpcaster } from "@/packages/infrastructure/event-sourcing/event-upcaster";
import { TradeRecordEventMapper } from "../../infrastructure/persistence/trade-record-event.mapper";
import { TradeRecordsProjectionRebuilder } from "../../infrastructure/projections/trade-records.projection-rebuilder";
import { TradeRecordRepositoryDaoImpl } from "../../infrastructure/repositories/trade-record.repository.dao-impl";
import type { TradeRecordFailedEventsDao } from "../../infrastructure/daos/trade-record-failed-events.dao";
import { DeferredCommandQueueInProcess } from "@/packages/infrastructure/deferred-command/deferred-command-queue.in-process";
import { CONFLICT_RETRIES } from "./trade-records.constants";
import { RetryOnConflictCommandBus } from "@/packages/infrastructure/command-bus/command-bus.retry-on-conflict";
import type { DeferredCommandFailures } from "@/packages/application/deferred-command-failures";
import { DeferredCommandFailuresDaoAdapter } from "../../infrastructure/queue/deferred-command-failures.dao-adapter";
import { RetryPolicy } from "@/packages/infrastructure/deferred-command/retry-policy";
import type { Timer } from "@/packages/infrastructure/deferred-command/timer";
import { TradeRecordFailedEventsDaoDrizzle } from "../daos/trade-record-failed-events.dao.drizzle";
import { TimerTimeoutAdapter } from "@/packages/external/scheduling/timer.timeout-adapter";
import { bindTradeRecordListeners } from "./trade-records-listeners.bindings";
import { bindTradeRecordCommands } from "./trade-records-commands.bindings";
import { bindTradeRecordQueries } from "./trade-records-queries.bindings";
import { bindTradeRecordsDashboard } from "./trade-records-dashboard.bindings";
import { bindLateCredits } from "./trade-records-late-credits.bindings";
import { bindTradeRecordReconciler } from "./trade-records-reconciler.bindings";
import { TradeRecordEventsDaoDrizzle } from "../daos/trade-record-events.dao.drizzle";
import { TradeRecordsProjectionDaoDrizzle } from "../daos/trade-records-projection.dao.drizzle";
import {
    TRADE_RECORD_EVENT_MAPPER,
    TRADE_RECORD_COMMAND_BUS,
    TRADE_RECORD_COMMAND_QUEUE,
    TRADE_RECORD_FAILURES,
    TRADE_RECORD_FAILED_EVENTS_DAO,
    TRADE_RECORD_RETRY_POLICY,
    TRADE_RECORD_TIMER,
    TRADE_RECORD_EVENTS_DAO,
    TRADE_RECORD_REPOSITORY,
    TRADE_RECORD_UPCASTERS,
    TRADE_RECORDS_PROJECTION_DAO,
    TRADE_RECORDS_REBUILDER,
} from "./trade-records.identifiers";

const MAX_ATTEMPTS = 6;
const BASE_RETRY_DELAY_MS = 2_000;
const NO_UPCASTERS_YET: readonly EventUpcaster[] = [];

export class TradeRecordsModule extends ContainerModule {
    constructor() {
        super((options) => TradeRecordsModule.bindAll(options));
    }

    private static bindAll(options: ContainerModuleLoadOptions): void {
        TradeRecordsModule.bindPersistence(options);
        TradeRecordsModule.bindQueue(options);
        bindTradeRecordCommands(options);
        bindTradeRecordListeners(options);
        bindTradeRecordReconciler(options);
        bindLateCredits(options);
        bindTradeRecordQueries(options);
        bindTradeRecordsDashboard(options);
    }

    private static bindPersistence({ bind }: ContainerModuleLoadOptions): void {
        bind(TRADE_RECORD_EVENTS_DAO)
            .toResolvedValue(
                (database: DrizzleDatabase, logger: Logger, context: LogContext) =>
                    new TradeRecordEventsDaoLoggingDecorator(
                        new TradeRecordEventsDaoDrizzle(database),
                        logger,
                        context,
                    ),
                [DATABASE, LOGGER, LOG_CONTEXT],
            )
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

    private static bindQueue({ bind }: ContainerModuleLoadOptions): void {
        bind(TRADE_RECORD_FAILED_EVENTS_DAO)
            .toResolvedValue((database: DrizzleDatabase) => new TradeRecordFailedEventsDaoDrizzle(database), [DATABASE])
            .inSingletonScope();
        bind(TRADE_RECORD_FAILURES)
            .toResolvedValue(
                (failedEvents: TradeRecordFailedEventsDao, logger: Logger) =>
                    new DeferredCommandFailuresDaoAdapter(failedEvents, logger),
                [TRADE_RECORD_FAILED_EVENTS_DAO, LOGGER],
            )
            .inSingletonScope();
        bind(TRADE_RECORD_RETRY_POLICY).toConstantValue(new RetryPolicy(MAX_ATTEMPTS, BASE_RETRY_DELAY_MS));
        bind(TRADE_RECORD_TIMER)
            .toResolvedValue(() => new TimerTimeoutAdapter())
            .inSingletonScope();
        bind(TRADE_RECORD_COMMAND_BUS)
            .toResolvedValue(
                (commandBus: CommandBus) => new RetryOnConflictCommandBus(commandBus, CONFLICT_RETRIES),
                [COMMAND_BUS],
            )
            .inSingletonScope();
        bind(TRADE_RECORD_COMMAND_QUEUE)
            .toResolvedValue(TradeRecordsModule.createQueue, [
                TRADE_RECORD_COMMAND_BUS,
                TRADE_RECORD_FAILURES,
                TRADE_RECORD_RETRY_POLICY,
                TRADE_RECORD_TIMER,
                CLOCK,
                LOGGER,
                LOG_CONTEXT,
            ])
            .inSingletonScope();
    }

    private static createQueue(
        commandBus: CommandBus,
        failures: DeferredCommandFailures,
        policy: RetryPolicy,
        timer: Timer,
        clock: Clock,
        logger: Logger,
        context: LogContext,
    ): DeferredCommandQueueInProcess {
        return new DeferredCommandQueueInProcess(commandBus, failures, policy, timer, clock, logger, context);
    }
}
