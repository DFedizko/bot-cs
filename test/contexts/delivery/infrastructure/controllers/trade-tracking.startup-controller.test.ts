import { logged } from "@/__builders__/logged.builder";
import { TRADE_TRACKING_LOG_EVENTS } from "@/contexts/delivery/application/trade-tracking.log-events";
import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { COMMAND_BUS } from "@/packages/external/di/packages.identifiers";
import { TRACKING_STARTUP } from "@/contexts/delivery/external/di/delivery.identifiers";
import { RenewTradeTrackingCommand } from "@/contexts/delivery/application/renew-trade-tracking/renew-trade-tracking.command";
import { ACCOUNT_ID } from "@/contexts/delivery/domain/__builders__/delivery.builder";

const DISPATCH_FAILURE = "bus down";

let container: Container;

describe("TradeTrackingStartupController", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should renew the account's trade tracking at startup", async () => {
        const dispatchSpy = jest.spyOn(container.get(COMMAND_BUS), "dispatch").mockResolvedValue();

        await container.get(TRACKING_STARTUP).start(ACCOUNT_ID);

        expect(dispatchSpy).toHaveBeenCalledWith(new RenewTradeTrackingCommand(ACCOUNT_ID));
    });

    it("Should log a renewal it could not start instead of stopping the startup", async () => {
        jest.spyOn(container.get(COMMAND_BUS), "dispatch").mockRejectedValue(new Error(DISPATCH_FAILURE));

        await container.get(TRACKING_STARTUP).start(ACCOUNT_ID);

        expect(logged(container).entriesOf(TRADE_TRACKING_LOG_EVENTS.START_FAILED)).toEqual([
            expect.objectContaining({
                level: "error",
                fields: { accountId: ACCOUNT_ID },
                error: expect.objectContaining({ message: DISPATCH_FAILURE }),
            }),
        ]);
    });
});
