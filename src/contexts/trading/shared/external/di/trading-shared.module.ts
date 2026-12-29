import { ContainerModule, type ContainerModuleLoadOptions } from "inversify";
import {
    ASYNC_EVENT_BUS,
    CLOCK,
    ENV,
    HTTP_CLIENT_FACTORY,
    LOGGER,
    STOPWATCH,
} from "@/packages/external/di/packages.identifiers";
import type { Clock } from "@/packages/application/clock";
import type { EventBus } from "@/packages/application/event-bus";
import { MarketConnectionWsController } from "../../infrastructure/controllers/market-connection.ws-controller";
import type { Stopwatch } from "@/packages/application/stopwatch";
import { HttpClientLoggingDecorator } from "@/packages/infrastructure/http/http-client.logging-decorator";
import { CSG_LOG_EVENTS } from "../../infrastructure/csgoempire/csg.log-events";
import type { Logger } from "@/packages/application/logger";
import type { HttpClientFactory } from "@/packages/external/http/client/http-client.factory";
import type { HttpClient } from "@/packages/infrastructure/http/http-client";
import { CsgoempireHttpClientFactory } from "../csgoempire/http/csgoempire.http-client";
import { SocketMetadataHttpAdapter } from "../csgoempire/http/socket-metadata.http.adapter";
import { CsgoempireWsClient } from "../csgoempire/csgoempire.ws-client";
import { InitCsgSessionWsController } from "../../infrastructure/controllers/init-csg-session.ws-controller";
import type { CsgWsClient } from "../../infrastructure/csgoempire/csg.ws-client";
import type {
    GetSocketMetadataIO,
    SocketMetadataHttp,
} from "../../infrastructure/csgoempire/http/socket-metadata.http";
import {
    CSG_WS_CLIENT,
    CSGOEMPIRE_HTTP_CLIENT,
    INIT_CSG_SESSION,
    MARKET_CONNECTION,
    SOCKET_METADATA,
    SOCKET_METADATA_HTTP,
} from "./trading-shared.identifiers";

export class TradingSharedModule extends ContainerModule {
    constructor() {
        super((options) => TradingSharedModule.bindAll(options));
    }

    private static bindAll({ bind }: ContainerModuleLoadOptions): void {
        bind(CSGOEMPIRE_HTTP_CLIENT)
            .toResolvedValue(TradingSharedModule.createHttpClient, [HTTP_CLIENT_FACTORY, ENV, LOGGER, STOPWATCH])
            .inSingletonScope();
        bind(SOCKET_METADATA_HTTP)
            .toResolvedValue(
                (httpClient: HttpClient) => new SocketMetadataHttpAdapter(httpClient),
                [CSGOEMPIRE_HTTP_CLIENT],
            )
            .inSingletonScope();
        bind(SOCKET_METADATA)
            .toResolvedValue((http: SocketMetadataHttp) => http.getSocketMetadata(), [SOCKET_METADATA_HTTP])
            .inSingletonScope();
        bind(CSG_WS_CLIENT).toResolvedValue(TradingSharedModule.createWsClient, [SOCKET_METADATA]).inSingletonScope();
        bind(INIT_CSG_SESSION)
            .toResolvedValue(TradingSharedModule.createSession, [CSG_WS_CLIENT, SOCKET_METADATA_HTTP, LOGGER])
            .inSingletonScope();
        bind(MARKET_CONNECTION)
            .toResolvedValue(
                (ws: CsgWsClient, bus: EventBus, clock: Clock) => new MarketConnectionWsController(ws, bus, clock),
                [CSG_WS_CLIENT, ASYNC_EVENT_BUS, CLOCK],
            )
            .inSingletonScope();
    }

    private static createHttpClient(
        factory: HttpClientFactory,
        env: AppEnv,
        logger: Logger,
        stopwatch: Stopwatch,
    ): HttpClient {
        return new HttpClientLoggingDecorator(
            CsgoempireHttpClientFactory.create(factory, env.CSGOEMPIRE_API_KEY),
            logger,
            stopwatch,
            { call: CSG_LOG_EVENTS.CALL, callFailed: CSG_LOG_EVENTS.CALL_FAILED },
        );
    }

    private static createWsClient(metadata: GetSocketMetadataIO.Response): CsgWsClient {
        return new CsgoempireWsClient({ id: metadata.user.id, socketToken: metadata.socket_token });
    }

    private static createSession(
        wsClient: CsgWsClient,
        socketMetadataHttp: SocketMetadataHttp,
        logger: Logger,
    ): InitCsgSessionWsController {
        return new InitCsgSessionWsController(wsClient, socketMetadataHttp, logger);
    }
}
