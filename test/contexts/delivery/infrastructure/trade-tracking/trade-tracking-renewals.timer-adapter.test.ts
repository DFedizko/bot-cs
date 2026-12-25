import { logged } from "@/__builders__/logged.builder";
import { TRADE_TRACKING_LOG_EVENTS } from "@/contexts/delivery/application/trade-tracking.log-events";
import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { COMMAND_BUS } from "@/packages/external/di/packages.identifiers";
import { CLOCK, TRACKING_RENEWALS } from "@/contexts/delivery/external/di/delivery.identifiers";
import { RenewTradeTrackingCommand } from "@/contexts/delivery/application/renew-trade-tracking/renew-trade-tracking.command";
import { ACCOUNT_ID } from "@/contexts/delivery/domain/__builders__/delivery.builder";
import {
    DAY_MS,
    HOUR_MS,
    renewalTimer,
} from "../../application/renew-trade-tracking/__builders__/tracking-scenario.builder";

const OTHER_ACCOUNT_ID = 900004;
const FIRST_RETRY_MS = 60_000;
const MAX_RETRY_MS = 30 * FIRST_RETRY_MS;
const MANY_FAILURES = 10;
const THIRTY_DAYS_MS = 30 * DAY_MS;
const DISPATCH_FAILURE = "bus down";

const renewIn = (container: Container, delayMs: number, accountId = ACCOUNT_ID): void =>
    container.get(TRACKING_RENEWALS).renewAt(accountId, container.get(CLOCK).now() + delayMs);

const failTimes = (container: Container, times: number): number[] =>
    Array.from({ length: times }, () => container.get(TRACKING_RENEWALS).retryLater(ACCOUNT_ID));

let container: Container;

describe("TradeTrackingRenewalsTimerAdapter", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should plan the renewal for the given time", () => {
        renewIn(container, HOUR_MS);

        expect(renewalTimer(container).pendingDelays()).toEqual([HOUR_MS]);
    });

    it("Should renew at once when the time has passed", () => {
        renewIn(container, -HOUR_MS);

        expect(renewalTimer(container).pendingDelays()).toEqual([0]);
    });

    it("Should check again within a day when the expiry is further away than a timer can wait", () => {
        renewIn(container, THIRTY_DAYS_MS);

        expect(renewalTimer(container).pendingDelays()).toEqual([DAY_MS]);
    });

    it("Should keep one planned renewal per account", () => {
        renewIn(container, HOUR_MS);

        renewIn(container, 2 * HOUR_MS);

        expect(renewalTimer(container).pendingDelays()).toEqual([2 * HOUR_MS]);
    });

    it("Should keep each account's renewal apart", () => {
        renewIn(container, HOUR_MS, OTHER_ACCOUNT_ID);

        renewIn(container, 2 * HOUR_MS);

        expect(renewalTimer(container).pendingDelays()).toEqual([HOUR_MS, 2 * HOUR_MS]);
    });

    it("Should dispatch the renewal of the account when its time comes", async () => {
        const dispatchSpy = jest.spyOn(container.get(COMMAND_BUS), "dispatch").mockResolvedValue();
        renewIn(container, HOUR_MS);

        await renewalTimer(container).runPending();

        expect(dispatchSpy).toHaveBeenCalledWith(new RenewTradeTrackingCommand(ACCOUNT_ID));
    });

    it("Should log a renewal it could not dispatch instead of crashing the timer", async () => {
        jest.spyOn(container.get(COMMAND_BUS), "dispatch").mockRejectedValue(new Error(DISPATCH_FAILURE));
        renewIn(container, HOUR_MS);

        await renewalTimer(container).runPending();

        expect(logged(container).entriesOf(TRADE_TRACKING_LOG_EVENTS.RENEWAL_RUN_FAILED)).toEqual([
            expect.objectContaining({
                level: "error",
                fields: { accountId: ACCOUNT_ID },
                error: expect.objectContaining({ message: DISPATCH_FAILURE }),
            }),
        ]);
    });

    it("Should count the failures in a row", () => {
        const counts = failTimes(container, 3);

        expect(counts).toEqual([1, 2, 3]);
    });

    it("Should double the wait after each failure", () => {
        failTimes(container, 3);

        expect(renewalTimer(container).pendingDelays()).toEqual([4 * FIRST_RETRY_MS]);
    });

    it("Should never wait longer than the max retry delay", () => {
        failTimes(container, MANY_FAILURES);

        expect(renewalTimer(container).pendingDelays()).toEqual([MAX_RETRY_MS]);
    });

    it("Should count failures from zero again after a planned renewal", () => {
        failTimes(container, 3);
        renewIn(container, HOUR_MS);

        const counts = failTimes(container, 1);

        expect(counts).toEqual([1]);
    });
});
