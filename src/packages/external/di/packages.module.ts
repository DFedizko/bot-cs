import { ContainerModule, type ContainerModuleLoadOptions } from "inversify";
import type { Command } from "@/packages/building-blocks/command";
import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import {
    CommandBusLogContextDecorator,
    type LogCorrelation,
} from "@/packages/infrastructure/command-bus/command-bus.log-context-decorator";
import { CommandBusInMemory } from "@/packages/infrastructure/command-bus/command-bus.in-memory";
import type { Query } from "@/packages/building-blocks/query";
import type { QueryHandler } from "@/packages/building-blocks/query-handler";
import type { QueryResponse } from "@/packages/building-blocks/query-response";
import { QueryBusInMemory } from "@/packages/infrastructure/query-bus/query-bus.in-memory";
import { CommandDispatcherErrorBoundary } from "@/packages/infrastructure/command-bus/command-dispatcher.error-boundary";
import type { CommandBus } from "@/packages/application/command-bus";
import { UnhandledErrorTrapLoggingAdapter } from "@/packages/infrastructure/process/unhandled-error-trap.logging-adapter";
import type { ProcessEvents } from "@/packages/infrastructure/process/process-events";
import pino, { type DestinationStream } from "pino";
import type { LogContext } from "@/packages/application/log-context";
import { LogContextAlsAdapter } from "../logging/log-context.als-adapter";
import { LoggerPinoAdapter } from "../logging/logger.pino-adapter";
import { pinoOptions } from "../logging/pino-options";
import { logDestinations } from "../logging/log-destinations";
import { LogDestinationFallbackDecorator } from "../logging/log-destination.fallback-decorator";
import { PACKAGES_LOG_EVENTS } from "@/packages/application/log-events";
import { DEFAULT_LOG_DIRECTORY, DEFAULT_LOG_LEVEL, DEFAULT_LOG_RETENTION_DAYS } from "../logging/log-defaults";
import { EventBusInMemoryAsync } from "../event-bus/event-bus.in-memory-async";
import { EventBusInMemorySync } from "../event-bus/event-bus.in-memory-sync";
import { HttpClientFactoryAdapter } from "../http/client/http-client.factory.adapter";
import { HttpServerBunAdapter } from "../http/server/http-server.bun-adapter";
import { EventStreamSseAdapter } from "../http/server/event-stream.sse-adapter";
import { TimerTimeoutAdapter } from "../scheduling/timer.timeout-adapter";
import type { Clock } from "@/packages/application/clock";
import { ClockSystemAdapter } from "../clock/clock.system-adapter";
import { StopwatchPerformanceAdapter } from "../clock/stopwatch.performance-adapter";
import type { HttpErrorMapper, HttpErrorMapping } from "@/packages/infrastructure/http/http-error.mapper";
import { HttpErrorMapperByErrorClass } from "@/packages/infrastructure/http/http-error.mapper.by-error-class";
import type { Authenticator } from "@/packages/infrastructure/auth/authenticator";
import { HttpServerAuthenticationDecorator } from "@/packages/infrastructure/http/http-server.authentication-decorator";
import { HttpServerRouteRecordingDecorator } from "@/packages/infrastructure/http/http-server.route-recording-decorator";
import { HttpErrorMapperLoggingDecorator } from "@/packages/infrastructure/http/http-error.mapper.logging-decorator";
import type { HttpServer } from "@/packages/infrastructure/http/http-server";
import { healthDoc } from "@/packages/infrastructure/http/docs/health.route-doc";
import { HealthHttpController } from "@/packages/infrastructure/http/health/health.http-controller";
import { ValidatorZodAdapter } from "../validation/validator.zod-adapter";
import { healthResponseSchema } from "../validation/health.response-schema";
import type { Logger } from "@/packages/application/logger";
import { AUTHENTICATOR } from "../auth/auth.identifiers";
import { ObservabilityProbeGrafanaAdapter } from "../observability/observability-probe.grafana-adapter";
import { TerminalStdoutAdapter } from "../terminal/terminal.stdout-adapter";
import {
    ASYNC_EVENT_BUS,
    CLOCK,
    STOPWATCH,
    COMMAND_BUS,
    COMMAND_DISPATCHER,
    COMMAND_HANDLER,
    ENV,
    EVENT_BUS,
    EVENT_STREAM,
    HEALTH_CONTROLLER,
    HTTP_CLIENT_FACTORY,
    HTTP_CONTROLLER,
    HTTP_ERROR_MAPPER,
    HTTP_ERROR_MAPPING,
    HTTP_ROUTE_CATALOG,
    HTTP_SERVER,
    LOGGER,
    LOG_CONTEXT,
    LOG_DESTINATION,
    OBSERVABILITY_PROBE,
    PROCESS_EVENTS,
    QUERY_BUS,
    QUERY_HANDLER,
    TERMINAL,
    UNHANDLED_ERROR_TRAP,
    RECORDING_HTTP_SERVER,
} from "./packages.identifiers";

const HTTP_CLIENT_PROVIDER = "axios";
const NO_CORRELATION: LogCorrelation = {};
const LOG_DESTINATION_GRACE_MS = 5_000;
const STDOUT = 1;
const PROBE_TIMEOUT_MS = 1_000;

const DEVELOPMENT: AppEnv["NODE_ENV"] = "development";

export class PackagesModule extends ContainerModule {
    private static readonly HEALTH_DOC = healthDoc(new ValidatorZodAdapter(healthResponseSchema));

    constructor(env: AppEnv, correlation: LogCorrelation = NO_CORRELATION) {
        super((options) => PackagesModule.bindAll(options, env, correlation));
    }

    private static bindAll({ bind }: ContainerModuleLoadOptions, env: AppEnv, correlation: LogCorrelation): void {
        bind(ENV).toConstantValue(env);
        bind(LOG_CONTEXT)
            .toResolvedValue(() => new LogContextAlsAdapter())
            .inSingletonScope();
        bind(LOG_DESTINATION)
            .toResolvedValue(() => PackagesModule.createLogDestination(env))
            .inSingletonScope();
        bind(LOGGER)
            .toResolvedValue(
                (context: LogContext, destination: DestinationStream) =>
                    PackagesModule.createLogger(env, context, destination),
                [LOG_CONTEXT, LOG_DESTINATION],
            )
            .inSingletonScope();
        bind(STOPWATCH)
            .toResolvedValue(() => new StopwatchPerformanceAdapter())
            .inSingletonScope();
        bind(CLOCK)
            .toResolvedValue(() => new ClockSystemAdapter())
            .inSingletonScope();
        bind(TERMINAL)
            .toResolvedValue(() => new TerminalStdoutAdapter())
            .inSingletonScope();
        bind(OBSERVABILITY_PROBE)
            .toResolvedValue(() => new ObservabilityProbeGrafanaAdapter(PROBE_TIMEOUT_MS))
            .inSingletonScope();
        bind(PROCESS_EVENTS).toConstantValue(process);
        bind(UNHANDLED_ERROR_TRAP)
            .toResolvedValue(
                (events: ProcessEvents, logger: Logger) => new UnhandledErrorTrapLoggingAdapter(events, logger),
                [PROCESS_EVENTS, LOGGER],
            )
            .inSingletonScope();
        bind(EVENT_BUS)
            .toResolvedValue(() => new EventBusInMemorySync())
            .inSingletonScope();
        bind(ASYNC_EVENT_BUS)
            .toResolvedValue(() => new EventBusInMemoryAsync())
            .inSingletonScope();
        bind(HTTP_CLIENT_FACTORY)
            .toResolvedValue(() => new HttpClientFactoryAdapter(HTTP_CLIENT_PROVIDER))
            .inSingletonScope();
        bind(COMMAND_BUS)
            .toResolvedValue(
                (handlers: CommandHandler<Command>[] | undefined, context: LogContext) =>
                    new CommandBusLogContextDecorator(PackagesModule.createCommandBus(handlers), context, correlation),
                [{ serviceIdentifier: COMMAND_HANDLER, isMultiple: true, optional: true }, LOG_CONTEXT],
            )
            .inSingletonScope();
        bind(QUERY_BUS)
            .toResolvedValue(PackagesModule.createQueryBus, [
                { serviceIdentifier: QUERY_HANDLER, isMultiple: true, optional: true },
            ])
            .inSingletonScope();
        bind(COMMAND_DISPATCHER)
            .toResolvedValue(
                (commandBus: CommandBus, logger: Logger) => new CommandDispatcherErrorBoundary(commandBus, logger),
                [COMMAND_BUS, LOGGER],
            )
            .inSingletonScope();
        bind(HTTP_ERROR_MAPPER)
            .toResolvedValue(PackagesModule.createErrorMapper, [
                LOGGER,
                { serviceIdentifier: HTTP_ERROR_MAPPING, isMultiple: true, optional: true },
            ])
            .inSingletonScope();
        bind(RECORDING_HTTP_SERVER)
            .toResolvedValue(
                (errorMapper: HttpErrorMapper) =>
                    new HttpServerRouteRecordingDecorator(new HttpServerBunAdapter(undefined, errorMapper)),
                [HTTP_ERROR_MAPPER],
            )
            .inSingletonScope();
        bind(HTTP_SERVER)
            .toResolvedValue(
                (server: HttpServer, authenticator: Authenticator, clock: Clock) =>
                    new HttpServerAuthenticationDecorator(
                        server,
                        authenticator,
                        PackagesModule.trustedOrigins(env),
                        clock,
                    ),
                [RECORDING_HTTP_SERVER, AUTHENTICATOR, CLOCK],
            )
            .inSingletonScope();
        bind(EVENT_STREAM)
            .toResolvedValue((clock: Clock) => new EventStreamSseAdapter(clock, new TimerTimeoutAdapter()), [CLOCK])
            .inSingletonScope();
        bind(HTTP_ROUTE_CATALOG).toService(RECORDING_HTTP_SERVER);
        bind(HEALTH_CONTROLLER)
            .toResolvedValue(
                (http: HttpServer) => new HealthHttpController(http, PackagesModule.HEALTH_DOC),
                [HTTP_SERVER],
            )
            .inSingletonScope();
        bind(HTTP_CONTROLLER).toService(HEALTH_CONTROLLER);
    }

    private static trustedOrigins({ NODE_ENV, PUBLIC_URL, HTTP_PORT }: AppEnv): string[] {
        const app = new URL(PUBLIC_URL).origin;
        return NODE_ENV === DEVELOPMENT ? [app, `http://localhost:${HTTP_PORT}`] : [app];
    }

    private static createLogDestination(env: AppEnv): DestinationStream {
        const transport = pino.transport(
            logDestinations({
                isTerminal: process.stdout.isTTY === true,
                level: env.LOG_LEVEL ?? DEFAULT_LOG_LEVEL,
                directory: env.LOG_DIRECTORY ?? DEFAULT_LOG_DIRECTORY,
                retentionDays: env.LOG_RETENTION_DAYS ?? DEFAULT_LOG_RETENTION_DAYS,
            }),
        );
        return new LogDestinationFallbackDecorator(transport, {
            openFallback: () => pino.destination({ dest: STDOUT, sync: true }),
            report: (error) => PackagesModule.reportLogFailure(error),
            whenConfirmed: (confirm) => setTimeout(confirm, LOG_DESTINATION_GRACE_MS).unref(),
        });
    }

    private static reportLogFailure(error: unknown): void {
        const message = error instanceof Error ? error.message : String(error);
        process.stderr.write(`${JSON.stringify({ event: PACKAGES_LOG_EVENTS.LOG_DESTINATION_FAILED, message })}\n`);
    }

    private static createLogger(env: AppEnv, context: LogContext, destination: DestinationStream): LoggerPinoAdapter {
        const level = env.LOG_LEVEL ?? DEFAULT_LOG_LEVEL;
        return new LoggerPinoAdapter(pino(pinoOptions({ level, context }), destination));
    }

    private static createErrorMapper(logger: Logger, mappings: HttpErrorMapping[] | undefined): HttpErrorMapper {
        return new HttpErrorMapperLoggingDecorator(new HttpErrorMapperByErrorClass(mappings), logger);
    }

    private static createQueryBus(
        handlers: QueryHandler<Query<QueryResponse>, QueryResponse>[] | undefined,
    ): QueryBusInMemory {
        const queryBus = new QueryBusInMemory();
        handlers?.forEach((handler) => queryBus.register(handler));
        return queryBus;
    }

    private static createCommandBus(handlers: CommandHandler<Command>[] | undefined): CommandBusInMemory {
        const commandBus = new CommandBusInMemory();
        handlers?.forEach((handler) => commandBus.register(handler));
        return commandBus;
    }
}
