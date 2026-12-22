import { logged } from "@/__builders__/logged.builder";
import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { TRADE_TRACKING_LOG_EVENTS } from "@/contexts/delivery/application/trade-tracking.log-events";
import { CLOCK, RENEW_TRACKING_HANDLER } from "@/contexts/delivery/external/di/delivery.identifiers";
import { RenewTradeTrackingCommand } from "@/contexts/delivery/application/renew-trade-tracking/renew-trade-tracking.command";
import { ACCOUNT_ID } from "@/contexts/delivery/domain/__builders__/delivery.builder";
import { STEAM_ACCESS_TOKEN } from "../../external/http/csgoempire/__mocks__/trade-tracking.mock";
import {
    DAY_MS,
    HOUR_MS,
    RENEWAL_MARGIN_MS,
    givenTracking,
    renewalTimer,
} from "./__builders__/tracking-scenario.builder";

const NO_TOKEN = { has_access_token: false, access_token_expires_at: null };
const ONE_HOUR_LEFT = HOUR_MS;
const TEN_HOURS_LEFT = 10 * HOUR_MS;

const renewTracking = (container: Container): Promise<void> =>
    container.get(RENEW_TRACKING_HANDLER).handle(new RenewTradeTrackingCommand(ACCOUNT_ID));

let container: Container;

describe("RenewTradeTrackingCommandHandler", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should give CSGOEmpire the account's Steam access token when tracking has none", async () => {
        const http = givenTracking(container, { status: NO_TOKEN });
        const updateSpy = jest.spyOn(http, "updateAccessToken");

        await renewTracking(container);

        expect(updateSpy).toHaveBeenCalledWith({ access_token: STEAM_ACCESS_TOKEN });
    });

    it("Should renew a token that expires within the renewal margin", async () => {
        const http = givenTracking(container, { expiresInMs: ONE_HOUR_LEFT });
        const updateSpy = jest.spyOn(http, "updateAccessToken");

        await renewTracking(container);

        expect(updateSpy).toHaveBeenCalledTimes(1);
    });

    it("Should leave a token alone while it has more than the margin left", async () => {
        const http = givenTracking(container, { expiresInMs: TEN_HOURS_LEFT });
        const updateSpy = jest.spyOn(http, "updateAccessToken");

        await renewTracking(container);

        expect(updateSpy).not.toHaveBeenCalled();
    });

    it("Should plan the next renewal a margin before the current token expires", async () => {
        givenTracking(container, { expiresInMs: TEN_HOURS_LEFT });

        await renewTracking(container);

        expect(renewalTimer(container).pendingDelays()).toEqual([TEN_HOURS_LEFT - RENEWAL_MARGIN_MS]);
    });

    it("Should plan the next renewal a margin before the renewed token expires", async () => {
        givenTracking(container, { status: NO_TOKEN });

        await renewTracking(container);

        expect(renewalTimer(container).pendingDelays()).toEqual([DAY_MS - RENEWAL_MARGIN_MS]);
    });

    it("Should log the renewal and when the token now expires", async () => {
        givenTracking(container, { status: NO_TOKEN });

        await renewTracking(container);

        expect(logged(container).entriesOf(TRADE_TRACKING_LOG_EVENTS.RENEWED)).toEqual([
            {
                level: "info",
                event: TRADE_TRACKING_LOG_EVENTS.RENEWED,
                fields: {
                    accountId: ACCOUNT_ID,
                    expiresAt: new Date(container.get(CLOCK).now() + DAY_MS).toISOString(),
                },
            },
        ]);
    });

    it("Should never write the token in any log", async () => {
        givenTracking(container, { status: NO_TOKEN });

        await renewTracking(container);

        expect(JSON.stringify(logged(container).entries)).not.toContain(STEAM_ACCESS_TOKEN);
    });
});
