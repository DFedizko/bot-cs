import SteamUser from "steam-user";
import SteamCommunity from "steamcommunity";
import TradeOfferManager from "steam-tradeoffer-manager";
import type { Logger } from "@/packages/application/logger";
import type { Stopwatch } from "@/packages/application/stopwatch";
import type { SteamLogin } from "../../infrastructure/steam/steam-login";
import { SteamSessionsAdapter } from "../steam/steam-sessions.adapter";
import { SteamTradeSessionAdapter } from "../steam/steam-trade-session.adapter";
import { SteamRetry } from "../steam/steam-retry";
import { SteamLoginPause } from "../steam/steam-login-pause";
import type { SteamLibraries } from "../steam/steam-libraries";
import { SteamCall } from "../steam/steam-call";

const STEAM_BASE_DELAY_MS = 30_000;
const STEAM_MAX_ATTEMPTS = 4;
const STEAM_LOGIN_COOLDOWN_MS = 15 * 60_000;
const STEAM_CALL_TIMEOUT_MS = 30_000;
const LANGUAGE = "en";
const POLLING_DISABLED = -1;

export class SteamSessionsFactory {
    static create(logger: Logger, stopwatch: Stopwatch): SteamSessionsAdapter {
        const retry = new SteamRetry({
            baseDelayMs: STEAM_BASE_DELAY_MS,
            maxAttempts: STEAM_MAX_ATTEMPTS,
            sleep: (ms) => Bun.sleep(ms),
        });
        return new SteamSessionsAdapter(
            (login: SteamLogin) =>
                new SteamTradeSessionAdapter(login, {
                    logger,
                    stopwatch,
                    retry,
                    pause: SteamSessionsFactory.createLoginPause(),
                    libraries: SteamSessionsFactory.createLibraries(),
                    call: new SteamCall(STEAM_CALL_TIMEOUT_MS),
                }),
        );
    }

    private static createLoginPause(): SteamLoginPause {
        return new SteamLoginPause({ cooldownMs: STEAM_LOGIN_COOLDOWN_MS, now: () => Date.now() });
    }

    private static createLibraries(): SteamLibraries {
        const client = new SteamUser({ autoRelogin: false, dataDirectory: null });
        const community = new SteamCommunity();
        const manager = new TradeOfferManager({
            steam: client,
            community,
            language: LANGUAGE,
            useAccessToken: true,
            pollInterval: POLLING_DISABLED,
            dataDirectory: null,
        });
        return { client, community, manager };
    }
}
