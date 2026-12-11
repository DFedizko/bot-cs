import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { LOGGER } from "@/packages/external/di/packages.identifiers";
import {
    TRADE_RECONCILIATION_STARTUP,
    TRADE_RECONCILIATION_TIMER,
    TRADES_RECONCILER,
} from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { TradeReconciliationStartup } from "@/contexts/trade-records/infrastructure/controllers/trade-reconciliation.startup";
import type { HeldTimerFakeAdapter } from "../../external/scheduling/held-timer.fake-adapter";

const ACCOUNT_ID = 303119;
const settle = () => new Promise((resolve) => setImmediate(resolve));
const timer = () => container.get(TRADE_RECONCILIATION_TIMER) as HeldTimerFakeAdapter;

let container: Container;

describe("TradeReconciliationStartup", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should reconcile the account's trades at startup", async () => {
        const reconcileSpy = jest.spyOn(container.get(TRADES_RECONCILER), "reconcile").mockResolvedValue();

        await container.get(TRADE_RECONCILIATION_STARTUP).start(ACCOUNT_ID);

        expect(reconcileSpy).toHaveBeenCalledWith(ACCOUNT_ID);
    });

    it("Should reconcile again after the interval", async () => {
        const reconcileSpy = jest.spyOn(container.get(TRADES_RECONCILER), "reconcile").mockResolvedValue();
        await container.get(TRADE_RECONCILIATION_STARTUP).start(ACCOUNT_ID);

        timer().runNext();
        await settle();

        expect({ runs: reconcileSpy.mock.calls.length, delays: timer().delays }).toEqual({
            runs: 2,
            delays: [TradeReconciliationStartup.INTERVAL_MS],
        });
    });

    it("Should alert and keep the schedule when a reconciliation fails", async () => {
        jest.spyOn(container.get(TRADES_RECONCILER), "reconcile").mockRejectedValue(new Error("CSGOEmpire down"));
        const errorSpy = jest.spyOn(container.get(LOGGER), "error").mockImplementation(() => {});

        await container.get(TRADE_RECONCILIATION_STARTUP).start(ACCOUNT_ID);

        expect({ alert: errorSpy.mock.calls[0]?.[0], delays: timer().delays }).toEqual({
            alert: `[trade-record-alert] Could not reconcile the trades of account ${ACCOUNT_ID}: CSGOEmpire down`,
            delays: [TradeReconciliationStartup.INTERVAL_MS],
        });
    });
});
