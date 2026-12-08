import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { LOGGER } from "@/packages/external/di/packages.identifiers";
import { RENEW_TRACKING_HANDLER } from "@/contexts/delivery/external/di/delivery.identifiers";
import { RenewTradeTrackingCommand } from "@/contexts/delivery/application/renew-trade-tracking/renew-trade-tracking.command";
import { ACCOUNT_ID } from "@/contexts/delivery/domain/__builders__/delivery.builder";
import { DAY_MS, RENEWAL_MARGIN_MS, givenTracking, renewalTimer } from "./__builders__/tracking-scenario.builder";

const DRY_RUN_ENV = "development";
const NO_TOKEN = { has_access_token: false, access_token_expires_at: null };

const renewTracking = (container: Container): Promise<void> =>
    container.get(RENEW_TRACKING_HANDLER).handle(new RenewTradeTrackingCommand(ACCOUNT_ID));

let container: Container;

describe("RenewTradeTrackingCommandHandler in development", () => {
    beforeEach(() => {
        container = testContainer(DRY_RUN_ENV);
        jest.spyOn(container.get(LOGGER), "log").mockImplementation(() => {});
        jest.spyOn(container.get(LOGGER), "error").mockImplementation(() => {});
    });

    it("Should never send the token to CSGOEmpire", async () => {
        const http = givenTracking(container, { status: NO_TOKEN });
        const updateSpy = jest.spyOn(http, "updateAccessToken");

        await renewTracking(container);

        expect(updateSpy).not.toHaveBeenCalled();
    });

    it("Should log that it would renew the token", async () => {
        givenTracking(container, { status: NO_TOKEN });
        const logSpy = jest.spyOn(container.get(LOGGER), "log");

        await renewTracking(container);

        expect(logSpy).toHaveBeenCalledWith("[dry-run] Would renew the trade tracking token on CSGOEmpire");
    });

    it("Should plan the next would-be renewal a day later instead of retrying", async () => {
        givenTracking(container, { status: NO_TOKEN });

        await renewTracking(container);

        expect(renewalTimer(container).pendingDelays()).toEqual([DAY_MS - RENEWAL_MARGIN_MS]);
    });
});
