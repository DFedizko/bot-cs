import { EventEmitter } from "node:events";
import type { Container } from "inversify";
import { silentLogs } from "@/__builders__/silent-logs.builder";
import {
    HTTP_CLIENT_FACTORY,
    LOG_CONTEXT,
    LOGGER,
    OBSERVABILITY_PROBE,
    PROCESS_EVENTS,
    STOPWATCH,
    TERMINAL,
} from "@/packages/external/di/packages.identifiers";
import { TerminalFakeAdapter } from "@/packages/external/terminal/terminal.fake-adapter";
import { ObservabilityProbeFakeAdapter } from "@/packages/external/observability/observability-probe.fake-adapter";
import { LoggerInMemory } from "@/packages/infrastructure/logger/logger.in-memory";
import type { HttpClient } from "@/packages/infrastructure/http/http-client";
import { CSG_WS_CLIENT } from "@/contexts/trading/shared/external/di/trading-shared.identifiers";
import type { CsgWsClient } from "@/contexts/trading/shared/infrastructure/csgoempire/csg.ws-client";
import { BYMYKEL_CATALOG_HTTP } from "@/contexts/catalog/external/di/catalog.identifiers";
import { ByMykelCatalogHttpFakeAdapter } from "@/contexts/catalog/external/http/bymykel/bymykel-catalog.http.fake-adapter";
import { STEAM_SESSIONS } from "@/contexts/delivery/external/di/delivery.identifiers";
import { SteamSessionsAdapter } from "@/contexts/delivery/external/steam/steam-sessions.adapter";
import { SteamTradeSessionAdapter } from "@/contexts/delivery/external/steam/steam-trade-session.adapter";
import { SteamRetry } from "@/contexts/delivery/external/steam/steam-retry";
import { SteamCall } from "@/contexts/delivery/external/steam/steam-call";
import { SteamLoginPause } from "@/contexts/delivery/external/steam/steam-login-pause";
import type { SteamLibraries } from "@/contexts/delivery/external/steam/steam-libraries";

export type LiveProviders = { http: HttpClient; socket: CsgWsClient; steam: SteamLibraries };

const RETRY_BASE_MS = 30_000;
const RETRY_ATTEMPTS = 4;
const LOGIN_COOLDOWN_MS = 15 * 60_000;
const CALL_TIMEOUT_MS = 30_000;

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

const steamSessions = (container: Container, libraries: SteamLibraries): SteamSessionsAdapter =>
    new SteamSessionsAdapter(
        (login) =>
            new SteamTradeSessionAdapter(login, {
                logger: container.get(LOGGER),
                stopwatch: container.get(STOPWATCH),
                retry: new SteamRetry({ baseDelayMs: RETRY_BASE_MS, maxAttempts: RETRY_ATTEMPTS, sleep }),
                pause: new SteamLoginPause({ cooldownMs: LOGIN_COOLDOWN_MS, now: () => Date.now() }),
                libraries,
                call: new SteamCall(CALL_TIMEOUT_MS),
            }),
    );

export const liveExternals =
    ({ http, socket, steam }: LiveProviders) =>
    (container: Container): Container => {
        silentLogs(container);
        container.rebind(LOGGER).toConstantValue(new LoggerInMemory(container.get(LOG_CONTEXT)));
        container.rebind(HTTP_CLIENT_FACTORY).toConstantValue({ create: () => http });
        container.rebind(CSG_WS_CLIENT).toConstantValue(socket);
        container.rebind(STEAM_SESSIONS).toConstantValue(steamSessions(container, steam));
        container.rebind(BYMYKEL_CATALOG_HTTP).toConstantValue(new ByMykelCatalogHttpFakeAdapter());
        container.rebind(TERMINAL).toConstantValue(new TerminalFakeAdapter());
        container.rebind(OBSERVABILITY_PROBE).toConstantValue(new ObservabilityProbeFakeAdapter());
        container.rebind(PROCESS_EVENTS).toConstantValue(new EventEmitter());
        return container;
    };
