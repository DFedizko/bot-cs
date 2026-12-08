import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { CLOCK, TRADE_TRACKING } from "@/contexts/delivery/external/di/delivery.identifiers";
import { TradeTrackingToken } from "@/contexts/delivery/domain/trade-tracking/trade-tracking-token";
import { STEAM_ACCESS_TOKEN, TRACKED_STEAM_ID } from "../../external/http/csgoempire/__mocks__/trade-tracking.mock";
import { HOUR_MS, givenTracking } from "../../application/renew-trade-tracking/__builders__/tracking-scenario.builder";

const UNREADABLE_DATE = "not a date";

let container: Container;

describe("CsgTradeTrackingGatewayAdapter", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should read the tracked Steam account and when its token expires", async () => {
        givenTracking(container, { expiresInMs: HOUR_MS });

        const status = await container.get(TRADE_TRACKING).getStatus();

        expect(status).toEqual({
            steamId: TRACKED_STEAM_ID,
            hasToken: true,
            expiresAtMs: container.get(CLOCK).now() + HOUR_MS,
        });
    });

    it("Should give no expiry it cannot read, so the token is renewed", async () => {
        givenTracking(container, { status: { access_token_expires_at: UNREADABLE_DATE } });

        const status = await container.get(TRADE_TRACKING).getStatus();

        expect(status.expiresAtMs).toBeUndefined();
    });

    it("Should give no expiry when CSGOEmpire has no token and sends a null expiry", async () => {
        givenTracking(container, { status: { has_access_token: false, access_token_expires_at: null } });

        const status = await container.get(TRADE_TRACKING).getStatus();

        expect(status).toEqual({ steamId: TRACKED_STEAM_ID, hasToken: false, expiresAtMs: undefined });
    });

    it("Should send CSGOEmpire the revealed token", async () => {
        const http = givenTracking(container);
        const updateSpy = jest.spyOn(http, "updateAccessToken");

        await container.get(TRADE_TRACKING).updateToken(new TradeTrackingToken(STEAM_ACCESS_TOKEN));

        expect(updateSpy).toHaveBeenCalledWith({ access_token: STEAM_ACCESS_TOKEN });
    });
});
