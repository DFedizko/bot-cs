import { AUTH_ENV } from "@/__builders__/auth-env.builder";
import { Container } from "inversify";
import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import type { Command } from "@/packages/building-blocks/command";
import { FooCommand } from "@/packages/building-blocks/__mocks__/foo.command";
import { PackagesModule } from "@/packages/external/di/packages.module";
import {
    COMMAND_BUS,
    COMMAND_HANDLER,
    ENV,
    ASYNC_EVENT_BUS,
    COMMAND_DISPATCHER,
    PROCESS_EVENTS,
    UNHANDLED_ERROR_TRAP,
    EVENT_BUS,
    HTTP_CLIENT_FACTORY,
    HTTP_ERROR_MAPPER,
    HTTP_ERROR_MAPPING,
    HTTP_ROUTE_CATALOG,
    HTTP_SERVER,
    LOGGER,
    LOG_CONTEXT,
    LOG_DESTINATION,
    QUERY_BUS,
    QUERY_HANDLER,
    CLOCK,
    STOPWATCH,
    TERMINAL,
    OBSERVABILITY_PROBE,
} from "@/packages/external/di/packages.identifiers";
import { AUTHENTICATOR } from "@/packages/external/auth/auth.identifiers";
import { AuthenticatorFakeAdapter } from "@/packages/external/auth/authenticator.fake-adapter";
import { TerminalStdoutAdapter } from "@/packages/external/terminal/terminal.stdout-adapter";
import { ObservabilityProbeGrafanaAdapter } from "@/packages/external/observability/observability-probe.grafana-adapter";
import { ClockSystemAdapter } from "@/packages/external/clock/clock.system-adapter";
import { StopwatchPerformanceAdapter } from "@/packages/external/clock/stopwatch.performance-adapter";
import { HttpErrorMapperLoggingDecorator } from "@/packages/infrastructure/http/http-error.mapper.logging-decorator";
import { HttpServerAuthenticationDecorator } from "@/packages/infrastructure/http/http-server.authentication-decorator";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { FooNotFoundError } from "@/packages/infrastructure/http/__stubs__/foo.errors";
import { LoggerPinoAdapter } from "@/packages/external/logging/logger.pino-adapter";
import { LogContextAlsAdapter } from "@/packages/external/logging/log-context.als-adapter";
import { Writable } from "node:stream";
import { PACKAGES_LOG_EVENTS } from "@/packages/application/log-events";
import { EventBusInMemoryAsync } from "@/packages/external/event-bus/event-bus.in-memory-async";
import { EventBusInMemorySync } from "@/packages/external/event-bus/event-bus.in-memory-sync";
import { CommandDispatcherErrorBoundary } from "@/packages/infrastructure/command-bus/command-dispatcher.error-boundary";
import { UnhandledErrorTrapLoggingAdapter } from "@/packages/infrastructure/process/unhandled-error-trap.logging-adapter";
import { CommandBusLogContextDecorator } from "@/packages/infrastructure/command-bus/command-bus.log-context-decorator";
import { HttpClientFactoryAdapter } from "@/packages/external/http/client/http-client.factory.adapter";
import { CommandNotRegisteredError } from "@/packages/error/command-not-registered.error";
import { FooQuery } from "@/packages/building-blocks/__mocks__/foo.query";
import { FooQueryHandler } from "@/packages/building-blocks/__mocks__/foo.query-handler";
import { QueryBusInMemory } from "@/packages/infrastructure/query-bus/query-bus.in-memory";
import { QueryNotRegisteredError } from "@/packages/error/query-not-registered.error";

const API_KEY = "api-key";
const ANY_FREE_PORT = 0;
const IN_MEMORY_DATABASE = ":memory:";
const FOO_ID = "foo-1";
const FOO_PATH = "/foos";
const ENVIRONMENTS: AppEnv["NODE_ENV"][] = ["development", "production"];

let container: Container;
let fooHandler: CommandHandler<Command>;

describe.each(ENVIRONMENTS)("PackagesModule in %s", (nodeEnv) => {
    beforeEach(() => {
        fooHandler = { subscribedTo: () => FooCommand.COMMAND_NAME, handle: jest.fn(async () => {}) };
        container = new Container();
        container.load(
            new PackagesModule({
                NODE_ENV: nodeEnv,
                CSGOEMPIRE_API_KEY: API_KEY,
                HTTP_PORT: ANY_FREE_PORT,
                DATABASE_PATH: IN_MEMORY_DATABASE,
                ...AUTH_ENV,
            }),
        );
        container.bind(AUTHENTICATOR).toConstantValue(new AuthenticatorFakeAdapter());
        container.rebind(LOG_DESTINATION).toConstantValue(new Writable({ write: (_line, _encoding, done) => done() }));
    });

    it("Should bind the validated enviroment", () => {
        const env = container.get(ENV);

        expect(env).toEqual({
            NODE_ENV: nodeEnv,
            CSGOEMPIRE_API_KEY: API_KEY,
            HTTP_PORT: ANY_FREE_PORT,
            DATABASE_PATH: IN_MEMORY_DATABASE,
            ...AUTH_ENV,
        });
    });

    it("Should bind the Pino logger", () => {
        const logger = container.get(LOGGER);

        expect(logger).toBeInstanceOf(LoggerPinoAdapter);
    });

    it("Should bind the log context kept across awaits", () => {
        const context = container.get(LOG_CONTEXT);

        expect(context).toBeInstanceOf(LogContextAlsAdapter);
    });

    it("Should bind the system clock", () => {
        const clock = container.get(CLOCK);

        expect(clock).toBeInstanceOf(ClockSystemAdapter);
    });

    it("Should bind the monotonic stopwatch", () => {
        const stopwatch = container.get(STOPWATCH);

        expect(stopwatch).toBeInstanceOf(StopwatchPerformanceAdapter);
    });

    it("Should bind the sync in-memory event bus for the core flow", () => {
        const eventBus = container.get(EVENT_BUS);

        expect(eventBus).toBeInstanceOf(EventBusInMemorySync);
    });

    it("Should bind one core event bus", () => {
        const eventBus = container.get(EVENT_BUS);

        expect(container.get(EVENT_BUS)).toBe(eventBus);
    });

    it("Should bind the async in-memory event bus for side effects", () => {
        const eventBus = container.get(ASYNC_EVENT_BUS);

        expect(eventBus).toBeInstanceOf(EventBusInMemoryAsync);
    });

    it("Should bind one async event bus", () => {
        const eventBus = container.get(ASYNC_EVENT_BUS);

        expect(container.get(ASYNC_EVENT_BUS)).toBe(eventBus);
    });

    it("Should bind the http client factory", () => {
        const httpClientFactory = container.get(HTTP_CLIENT_FACTORY);

        expect(httpClientFactory).toBeInstanceOf(HttpClientFactoryAdapter);
    });

    it("Should bind one in-memory command bus", () => {
        const commandBus = container.get(COMMAND_BUS);

        expect(container.get(COMMAND_BUS)).toBe(commandBus);
    });

    it("Should bind the in-memory command bus with no handlers", async () => {
        const commandBus = container.get(COMMAND_BUS);

        await expect(commandBus.dispatch(new FooCommand())).rejects.toThrow(CommandNotRegisteredError);
    });

    it("Should register every bound command handler on the command bus", async () => {
        container.bind(COMMAND_HANDLER).toConstantValue(fooHandler);
        const commandBus = container.get(COMMAND_BUS);

        await commandBus.dispatch(new FooCommand());

        expect(fooHandler.handle).toHaveBeenCalled();
    });

    it("Should resolve the command bus that keeps the commands' ids in the log context", () => {
        const commandBus = container.get(COMMAND_BUS);

        expect(commandBus).toBeInstanceOf(CommandBusLogContextDecorator);
    });

    it("Should resolve the query bus as a single in-memory adapter", () => {
        const queryBus = container.get(QUERY_BUS);

        expect([queryBus, container.get(QUERY_BUS)]).toEqual([expect.any(QueryBusInMemory), queryBus]);
    });

    it("Should bind the query bus with no handlers", async () => {
        const queryBus = container.get(QUERY_BUS);

        await expect(queryBus.ask(new FooQuery(FOO_ID))).rejects.toThrow(QueryNotRegisteredError);
    });

    it("Should register every bound query handler on the query bus", async () => {
        container.bind(QUERY_HANDLER).toConstantValue(new FooQueryHandler());
        const queryBus = container.get(QUERY_BUS);

        const response = await queryBus.ask(new FooQuery(FOO_ID));

        expect(response).toEqual({ foo: FOO_ID });
    });

    it("Should bind a command dispatcher that keeps failures away from the entry points", () => {
        const dispatcher = container.get(COMMAND_DISPATCHER);

        expect(dispatcher).toBeInstanceOf(CommandDispatcherErrorBoundary);
    });

    it("Should dispatch through the core command bus", async () => {
        container.bind(COMMAND_HANDLER).toConstantValue(fooHandler);
        const dispatcher = container.get(COMMAND_DISPATCHER);

        await dispatcher.dispatch(new FooCommand(), {});

        expect(fooHandler.handle).toHaveBeenCalled();
    });

    it("Should bind the running process as the source of process events", () => {
        const events = container.get(PROCESS_EVENTS);

        expect(events).toBe(process);
    });

    it("Should bind an unhandled error trap that logs what slips through", () => {
        const trap = container.get(UNHANDLED_ERROR_TRAP);

        expect(trap).toBeInstanceOf(UnhandledErrorTrapLoggingAdapter);
    });

    it("Should bind an http error mapper that logs server errors", () => {
        const errorMapper = container.get(HTTP_ERROR_MAPPER);

        expect(errorMapper).toBeInstanceOf(HttpErrorMapperLoggingDecorator);
    });

    it("Should log server errors with the bound logger", () => {
        const logSpy = jest.spyOn(container.get(LOGGER), "error");
        const error = new TypeError("Cannot read properties of undefined");

        container.get(HTTP_ERROR_MAPPER).map(error);

        expect(logSpy).toHaveBeenCalledWith(PACKAGES_LOG_EVENTS.API_REQUEST_FAILED, {}, error);
    });

    it("Should map errors with every bound http error mapping", () => {
        container.bind(HTTP_ERROR_MAPPING).toConstantValue({ error: FooNotFoundError, status: HttpStatus.NOT_FOUND });
        const errorMapper = container.get(HTTP_ERROR_MAPPER);

        const response = errorMapper.map(new FooNotFoundError());

        expect(response.status).toBe(HttpStatus.NOT_FOUND);
    });

    it("Should bind the terminal to stdout and the observability probe to Grafana", () => {
        const bound = [container.get(TERMINAL), container.get(OBSERVABILITY_PROBE)];

        expect(bound).toEqual([expect.any(TerminalStdoutAdapter), expect.any(ObservabilityProbeGrafanaAdapter)]);
    });

    it("Should bind an http server that closes its routes", () => {
        const httpServer = container.get(HTTP_SERVER);

        expect(httpServer).toBeInstanceOf(HttpServerAuthenticationDecorator);
    });

    it("Should catalog the routes of the bound http server", () => {
        container.get(HTTP_SERVER).get(FOO_PATH, () => ({}));

        const routes = container.get(HTTP_ROUTE_CATALOG).routes();

        expect(routes.map(({ path }) => path)).toEqual([FOO_PATH]);
    });

    it("Should bind one http server", () => {
        const httpServer = container.get(HTTP_SERVER);

        expect(container.get(HTTP_SERVER)).toBe(httpServer);
    });
});
