import { alertsOf } from "@/__builders__/alerts.builder";
import {
    TRADE_RECORD_ALERT,
    TRADE_RECORD_LOG_EVENTS,
} from "@/contexts/trade-records/application/trade-record.log-events";
import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import {
    LATE_CREDITS_WATCHER,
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

    it("Should look for late credits only after the reconciliation had its chance to record them", async () => {
        const order: string[] = [];
        jest.spyOn(container.get(TRADES_RECONCILER), "reconcile").mockImplementation(async () => {
            await settle();
            order.push("reconciled");
        });
        jest.spyOn(container.get(LATE_CREDITS_WATCHER), "check").mockImplementation(async () => {
            order.push("checked");
        });

        await container.get(TRADE_RECONCILIATION_STARTUP).start(ACCOUNT_ID);

        expect(order).toEqual(["reconciled", "checked"]);
    });

    it("Should still look for late credits when the reconciliation fails", async () => {
        jest.spyOn(container.get(TRADES_RECONCILER), "reconcile").mockRejectedValue(new Error("CSGOEmpire down"));
        const checkSpy = jest.spyOn(container.get(LATE_CREDITS_WATCHER), "check").mockResolvedValue();

        await container.get(TRADE_RECONCILIATION_STARTUP).start(ACCOUNT_ID);

        expect(checkSpy).toHaveBeenCalledWith(ACCOUNT_ID, false);
    });

    it("Should alert and keep the schedule when looking for late credits fails", async () => {
        jest.spyOn(container.get(TRADES_RECONCILER), "reconcile").mockResolvedValue();
        jest.spyOn(container.get(LATE_CREDITS_WATCHER), "check").mockRejectedValue(new Error("database is locked"));

        await container.get(TRADE_RECONCILIATION_STARTUP).start(ACCOUNT_ID);

        expect({
            events: alertsOf(container, TRADE_RECORD_ALERT).map(({ event }) => event),
            delays: timer().delays,
        }).toEqual({
            events: [TRADE_RECORD_LOG_EVENTS.CREDIT_CHECK_FAILED],
            delays: [TradeReconciliationStartup.INTERVAL_MS],
        });
    });

    it("Should alert and keep the schedule when a reconciliation fails", async () => {
        jest.spyOn(container.get(TRADES_RECONCILER), "reconcile").mockRejectedValue(new Error("CSGOEmpire down"));

        await container.get(TRADE_RECONCILIATION_STARTUP).start(ACCOUNT_ID);

        expect({ alerts: alertsOf(container, TRADE_RECORD_ALERT), delays: timer().delays }).toEqual({
            alerts: [
                {
                    level: "error",
                    event: TRADE_RECORD_LOG_EVENTS.RECONCILE_FAILED,
                    fields: { accountId: ACCOUNT_ID, alert: TRADE_RECORD_ALERT },
                    error: new Error("CSGOEmpire down"),
                },
            ],
            delays: [TradeReconciliationStartup.INTERVAL_MS],
        });
    });
});
