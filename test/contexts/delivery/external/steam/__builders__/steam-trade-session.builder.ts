import type { Container } from "inversify";
import { LOGGER, STOPWATCH } from "@/packages/external/di/packages.identifiers";
import { STEAM_SESSIONS } from "@/contexts/delivery/external/di/delivery.identifiers";
import { SteamSessionsAdapter } from "@/contexts/delivery/external/steam/steam-sessions.adapter";
import { SteamTradeSessionAdapter } from "@/contexts/delivery/external/steam/steam-trade-session.adapter";
import type { SteamLibraries } from "@/contexts/delivery/external/steam/steam-libraries";
import { SteamRetry } from "@/contexts/delivery/external/steam/steam-retry";
import { SteamCall } from "@/contexts/delivery/external/steam/steam-call";
import { SteamLoginPause } from "@/contexts/delivery/external/steam/steam-login-pause";
import type { SteamLogin } from "@/contexts/delivery/infrastructure/steam/steam-login";
import { SteamLibrariesFakeAdapter } from "../steam-libraries.fake-adapter";

export const RETRY_DELAY_MS = 30_000;
export const CALL_TIMEOUT_MS = 5;
const SINGLE_ATTEMPT = 1;
const LOGIN_COOLDOWN_MS = 60_000;
const NOW = 0;

export const steamLogin = (): SteamLogin => ({
    accountName: "buyer",
    password: "password",
    sharedSecret: "c2hhcmVk",
    identitySecret: "aWRlbnRpdHk=",
});

export const realSteamSession = (
    container: Container,
    libraries: SteamLibraries = new SteamLibrariesFakeAdapter(),
    maxAttempts = SINGLE_ATTEMPT,
): SteamTradeSessionAdapter =>
    new SteamTradeSessionAdapter(steamLogin(), {
        logger: container.get(LOGGER),
        stopwatch: container.get(STOPWATCH),
        retry: new SteamRetry({ baseDelayMs: RETRY_DELAY_MS, maxAttempts, sleep: async () => {} }),
        pause: new SteamLoginPause({ cooldownMs: LOGIN_COOLDOWN_MS, now: () => NOW }),
        libraries,
        call: new SteamCall(CALL_TIMEOUT_MS),
    });

export const givenRealSteam = (
    container: Container,
    libraries: SteamLibrariesFakeAdapter,
    maxAttempts = SINGLE_ATTEMPT,
): void => {
    const session = realSteamSession(container, libraries, maxAttempts);
    container.rebind(STEAM_SESSIONS).toConstantValue(new SteamSessionsAdapter(() => session));
};
