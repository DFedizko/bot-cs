import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { LOGGER } from "@/packages/external/di/packages.identifiers";
import { RENEW_TRACKING_HANDLER } from "@/contexts/delivery/external/di/delivery.identifiers";
import { RenewTradeTrackingCommand } from "@/contexts/delivery/application/renew-trade-tracking/renew-trade-tracking.command";
import { TRACKING_ALERT } from "@/contexts/delivery/application/renew-trade-tracking/renew-trade-tracking.command-handler";
import { ACCOUNT_ID } from "@/contexts/delivery/domain/__builders__/delivery.builder";
import { STEAM_ACCESS_TOKEN } from "../../external/http/csgoempire/__mocks__/trade-tracking.mock";
import { HOUR_MS, givenTracking, renewalTimer } from "./__builders__/tracking-scenario.builder";

const NO_TOKEN = { has_access_token: false, access_token_expires_at: null };
const OTHER_STEAM_ID = "76561198000000001";
const FIRST_RETRY_MS = 60_000;
const SHORT_LIVED_MS = HOUR_MS;
const FAILURES_BEFORE_ALERT = 3;

const renewTracking = (container: Container): Promise<void> =>
    container.get(RENEW_TRACKING_HANDLER).handle(new RenewTradeTrackingCommand(ACCOUNT_ID));

const failTimes = (container: Container, times: number): Promise<void> =>
    Array.from({ length: times }).reduce<Promise<void>>(
        (previous) => previous.then(() => renewTracking(container)),
        Promise.resolve(),
    );

let container: Container;

describe("RenewTradeTrackingCommandHandler failures", () => {
    beforeEach(() => {
        container = testContainer();
        jest.spyOn(container.get(LOGGER), "log").mockImplementation(() => {});
        jest.spyOn(container.get(LOGGER), "error").mockImplementation(() => {});
    });

    it("Should never hand CSGOEmpire the token of another Steam account", async () => {
        const http = givenTracking(container, { status: NO_TOKEN, steam: { steamId: OTHER_STEAM_ID } });
        const updateSpy = jest.spyOn(http, "updateAccessToken");

        await renewTracking(container);

        expect(updateSpy).not.toHaveBeenCalled();
    });

    it("Should alert at once when the Steam account is not the one CSGOEmpire tracks", async () => {
        givenTracking(container, { status: NO_TOKEN, steam: { steamId: OTHER_STEAM_ID } });
        const errorSpy = jest.spyOn(container.get(LOGGER), "error");

        await renewTracking(container);

        expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining(TRACKING_ALERT));
    });

    it("Should retry shortly when Steam gives no access token", async () => {
        givenTracking(container, { status: NO_TOKEN, steam: { accessTokenUnavailable: true } });

        await renewTracking(container);

        expect(renewalTimer(container).pendingDelays()).toEqual([FIRST_RETRY_MS]);
    });

    it("Should retry shortly when CSGOEmpire refuses the token", async () => {
        givenTracking(container, { status: NO_TOKEN, rejectedTokens: [STEAM_ACCESS_TOKEN] });

        await renewTracking(container);

        expect(renewalTimer(container).pendingDelays()).toEqual([FIRST_RETRY_MS]);
    });

    it("Should retry when the renewed token would expire within the margin", async () => {
        givenTracking(container, { status: NO_TOKEN, tokenLifetimeMs: SHORT_LIVED_MS });

        await renewTracking(container);

        expect(renewalTimer(container).pendingDelays()).toEqual([FIRST_RETRY_MS]);
    });

    it("Should wait longer after each failure in a row", async () => {
        givenTracking(container, { status: NO_TOKEN, steam: { accessTokenUnavailable: true } });

        await failTimes(container, FAILURES_BEFORE_ALERT);

        expect(renewalTimer(container).pendingDelays()).toEqual([FIRST_RETRY_MS * 4]);
    });

    it("Should only log a first failure", async () => {
        givenTracking(container, { status: NO_TOKEN, steam: { accessTokenUnavailable: true } });
        const errorSpy = jest.spyOn(container.get(LOGGER), "error");

        await renewTracking(container);

        expect(errorSpy).not.toHaveBeenCalled();
    });

    it("Should alert once failures repeat, as CSGOEmpire stops paying sales without tracking", async () => {
        givenTracking(container, { status: NO_TOKEN, steam: { accessTokenUnavailable: true } });
        const errorSpy = jest.spyOn(container.get(LOGGER), "error");

        await failTimes(container, FAILURES_BEFORE_ALERT);

        expect(errorSpy).toHaveBeenCalledWith(
            `${TRACKING_ALERT} Could not renew the trade tracking of account "${ACCOUNT_ID}" (failure ${FAILURES_BEFORE_ALERT}): Steam gave no web access token; CSGOEmpire pays no sale without it`,
        );
    });
});
