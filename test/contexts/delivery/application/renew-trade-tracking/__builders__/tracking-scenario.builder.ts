import type { Container } from "inversify";
import {
    CLOCK,
    CSG_TRADE_TRACKING_HTTP,
    RENEWAL_TIMER,
    STEAM_SESSIONS,
} from "@/contexts/delivery/external/di/delivery.identifiers";
import type { GetAutomationStatusData } from "@/contexts/delivery/infrastructure/http/csgoempire/get-automation-status";
import { SteamSessionsFakeAdapter } from "@/contexts/delivery/external/steam/steam-sessions.fake-adapter";
import type { SteamFakeScenario } from "@/contexts/delivery/external/steam/steam-trade-session.fake-adapter";
import {
    CsgTradeTrackingHttpFakeAdapter,
    type CsgTradeTrackingScenario,
} from "@/contexts/delivery/external/http/csgoempire/csg-trade-tracking.http.fake-adapter";
import type { RenewalTimerFakeAdapter } from "@/contexts/delivery/external/scheduling/renewal-timer.fake-adapter";
import { automationStatusData } from "../../../external/http/csgoempire/__mocks__/trade-tracking.mock";

export const HOUR_MS = 60 * 60 * 1000;
export const DAY_MS = 24 * HOUR_MS;
export const RENEWAL_MARGIN_MS = 2 * HOUR_MS;

type TrackingScenario = Omit<CsgTradeTrackingScenario, "status"> & {
    expiresInMs?: number;
    status?: Partial<GetAutomationStatusData>;
    steam?: SteamFakeScenario;
};

const CSG_MICROS_END = "000Z";
const ISO_MILLIS_END = "Z";

export const givenTracking = (
    container: Container,
    scenario: TrackingScenario = {},
): CsgTradeTrackingHttpFakeAdapter => {
    const clock = container.get(CLOCK);
    const expiresAt = clock.now() + (scenario.expiresInMs ?? DAY_MS);
    const status = automationStatusData({
        access_token_expires_at: new Date(expiresAt).toISOString().replace(ISO_MILLIS_END, CSG_MICROS_END),
        ...scenario.status,
    });
    const http = new CsgTradeTrackingHttpFakeAdapter(clock, { ...scenario, status });
    container.rebind(CSG_TRADE_TRACKING_HTTP).toConstantValue(http);
    container.rebind(STEAM_SESSIONS).toConstantValue(new SteamSessionsFakeAdapter([], scenario.steam));
    return http;
};

export const renewalTimer = (container: Container): RenewalTimerFakeAdapter =>
    container.get(RENEWAL_TIMER) as RenewalTimerFakeAdapter;
