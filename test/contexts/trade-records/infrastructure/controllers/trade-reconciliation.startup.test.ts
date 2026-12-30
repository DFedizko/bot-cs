import { alertsOf } from "@/__builders__/alerts.builder";
import {
    TRADE_RECORD_ALERT,
    TRADE_RECORD_LOG_EVENTS,
} from "@/contexts/trade-records/application/trade-record.log-events";
import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import {
    LATE_CREDITS_WATCHER,
    TRADE_LOCK_END_SCHEDULER,
    TRADE_LOCK_ENDS_RECONCILER,
    TRADE_RECONCILIATION_STARTUP,
    TRADE_RECONCILIATION_TIMER,
    TRADES_RECONCILER,
} from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { TradeReconciliationStartup } from "@/contexts/trade-records/infrastructure/controllers/trade-reconciliation.startup";
import type { HeldTimerFakeAdapter } from "../../external/scheduling/held-timer.fake-adapter";

const ACCOUNT_ID = 303119;
const settle = () => new Promise((resolve) => setImmediate(resolve));
const timer = () => container.get(TRADE_RECONCILIATION_TIMER) as HeldTimerFakeAdapter;
const holdRuns = () => {
    const { promise, resolve } = Promise.withResolvers<void>();
    let [runs, running, highest] = [0, 0, 0];
    jest.spyOn(container.get(TRADES_RECONCILER), "reconcile").mockImplementation(async () => {
        runs += 1;
        running += 1;
        highest = Math.max(highest, running);
        await promise;
        running -= 1;
    });
    return { runs: () => runs, highest: () => highest, release: resolve };
};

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

    it("Should schedule the lock ends before reading CSGOEmpire, and again with the dates it just read", async () => {
        const order: string[] = [];
        const follow = (step: string) => async () => void order.push(step);
        jest.spyOn(container.get(TRADES_RECONCILER), "reconcile").mockImplementation(follow("reconciled"));
        jest.spyOn(container.get(TRADE_LOCK_ENDS_RECONCILER), "reconcile").mockImplementation(follow("dated"));
        jest.spyOn(container.get(TRADE_LOCK_END_SCHEDULER), "schedule").mockImplementation(follow("scheduled"));

        await container.get(TRADE_RECONCILIATION_STARTUP).start(ACCOUNT_ID);

        expect(order).toEqual(["scheduled", "reconciled", "dated", "scheduled"]);
    });

    it("Should still read the lock ends and schedule them when the reconciliation fails", async () => {
        jest.spyOn(container.get(TRADES_RECONCILER), "reconcile").mockRejectedValue(new Error("CSGOEmpire down"));
        const datedSpy = jest.spyOn(container.get(TRADE_LOCK_ENDS_RECONCILER), "reconcile").mockResolvedValue();
        const scheduleSpy = jest.spyOn(container.get(TRADE_LOCK_END_SCHEDULER), "schedule").mockResolvedValue();

        await container.get(TRADE_RECONCILIATION_STARTUP).start(ACCOUNT_ID);

        expect([datedSpy.mock.calls.length, scheduleSpy.mock.calls.length]).toEqual([1, 2]);
    });

    it.each([
        {
            what: "reading the lock ends",
            failing: () => jest.spyOn(container.get(TRADE_LOCK_ENDS_RECONCILER), "reconcile"),
            events: [TRADE_RECORD_LOG_EVENTS.ACTIVE_TRADES_FAILED],
        },
        {
            what: "scheduling the lock ends",
            failing: () => jest.spyOn(container.get(TRADE_LOCK_END_SCHEDULER), "schedule"),
            events: [TRADE_RECORD_LOG_EVENTS.UNLOCK_CHECK_FAILED, TRADE_RECORD_LOG_EVENTS.UNLOCK_CHECK_FAILED],
        },
    ])("Should alert and do the rest of the run when $what fails", async ({ failing, events }) => {
        jest.spyOn(container.get(TRADES_RECONCILER), "reconcile").mockResolvedValue();
        failing().mockRejectedValue(new Error("no answer"));
        const checkSpy = jest.spyOn(container.get(LATE_CREDITS_WATCHER), "check").mockResolvedValue();

        await container.get(TRADE_RECONCILIATION_STARTUP).start(ACCOUNT_ID);

        expect({
            events: alertsOf(container, TRADE_RECORD_ALERT).map(({ event }) => event),
            checks: checkSpy.mock.calls,
            delays: timer().delays,
        }).toEqual({
            events: [...events],
            checks: [[ACCOUNT_ID, true]],
            delays: [TradeReconciliationStartup.INTERVAL_MS],
        });
    });

    describe("When it is asked to run soon", () => {
        it("Should run once a while later, however often it was asked", async () => {
            const reconcileSpy = jest.spyOn(container.get(TRADES_RECONCILER), "reconcile").mockResolvedValue();
            const startup = container.get(TRADE_RECONCILIATION_STARTUP);
            startup.runSoon(ACCOUNT_ID);
            startup.runSoon(ACCOUNT_ID);
            expect({ runs: reconcileSpy.mock.calls.length, delays: timer().delays }).toEqual({
                runs: 0,
                delays: [TradeReconciliationStartup.SOON_MS],
            });

            timer().runNext();
            await settle();

            expect({ runs: reconcileSpy.mock.calls, delays: timer().delays }).toEqual({
                runs: [[ACCOUNT_ID]],
                delays: [],
            });
        });

        it("Should run after the run in progress, never both at once", async () => {
            const { runs, highest, release } = holdRuns();
            const startup = container.get(TRADE_RECONCILIATION_STARTUP);
            const first = startup.start(ACCOUNT_ID);
            startup.runSoon(ACCOUNT_ID);
            timer().runNext();
            await settle();
            expect(runs()).toBe(1);

            release();
            await first;

            expect({ runs: runs(), highest: highest(), delays: timer().delays }).toEqual({
                runs: 2,
                highest: 1,
                delays: [TradeReconciliationStartup.INTERVAL_MS],
            });
        });
    });
});
