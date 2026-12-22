import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { logged } from "@/__builders__/logged.builder";
import { DELIVERY_ALERT, DELIVERY_LOG_EVENTS } from "@/contexts/delivery/application/delivery.log-events";
import { ASYNC_EVENT_BUS, ASYNC_EVENT_LISTENER } from "@/packages/external/di/packages.identifiers";
import {
    CSG_DELIVERY_HTTP,
    OFFER_ACCEPTANCE_GATEWAY,
    RECEIVED_OFFERS_GATEWAY,
} from "@/contexts/delivery/external/di/delivery.identifiers";
import { DeliveryStatus } from "@/contexts/delivery/domain/delivery/delivery-status";
import { ACCOUNT_ID, MARKET_NAME, TRADE_ID } from "@/contexts/delivery/domain/__builders__/delivery.builder";
import { givenDelivery } from "../../application/__builders__/delivery-scenario.builder";
import {
    deliveryStatus,
    disputeTimes,
    fakeScheduler,
    flushChecks,
    moveClockTo,
    startTracking,
    tickUntil,
    trackedDelivery,
} from "../../__builders__/tracking.builder";

const SENT_AT = Date.parse("2026-12-22T13:04:03Z");
const EXPIRES_AT = Date.parse("2026-12-22T13:35:07Z");
const DISPUTE_AT = Date.parse("2026-12-22T13:30:07Z");
const FALLBACK_DISPUTE_AT = Date.parse("2026-12-22T13:29:03Z");
const TWELVE_HOURS_LATER = Date.parse("2026-12-23T01:04:03Z");
const TWELVE_HOURS_DISPUTE_AT = Date.parse("2026-12-23T00:59:03Z");
const NEAR_DEADLINE = Date.parse("2026-12-22T13:33:00Z");
const AFTER_DEADLINE = Date.parse("2026-12-22T13:36:00Z");
const NEXT_DAY = Date.parse("2026-12-23T13:04:03Z");
const ONE_MS = 1;
const DISPUTE_REFUSED = new Error("HTTP error 400");
const STEAM_DOWN = new Error("ECONNRESET");
const RATE_LIMITED = new Error("HTTP error 429 Too Many Requests");
const ALERT_FIELDS = {
    tradeId: TRADE_ID,
    accountId: ACCOUNT_ID,
    itemName: MARKET_NAME,
    deadline: new Date(EXPIRES_AT).toISOString(),
    alert: DELIVERY_ALERT,
};

const sentTrade = (expiresAt?: number) => trackedDelivery({ sentAt: SENT_AT, expiresAt });

const trackAt = async (time: number, expiresAt?: number): Promise<void> => {
    moveClockTo(container, time);
    await startTracking(container, sentTrade(expiresAt));
};

const spyOnOffers = () => jest.spyOn(container.get(RECEIVED_OFFERS_GATEWAY), "listReceivedActive");
const spyOnDispute = () => jest.spyOn(container.get(CSG_DELIVERY_HTTP), "disputeTrade");

let container: Container;

describe("DeliveryTracker near the trade's deadline", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should not dispute more than five minutes before the deadline", async () => {
        await givenDelivery(container, { offers: [] });
        await trackAt(SENT_AT, EXPIRES_AT);
        moveClockTo(container, DISPUTE_AT - ONE_MS);

        await fakeScheduler(container).tick();

        expect(await deliveryStatus(container)).toBe(DeliveryStatus.AWAITING_OFFER);
    });

    it("Should dispute five minutes before the deadline and stop tracking", async () => {
        await givenDelivery(container, { offers: [] });
        container.get(ASYNC_EVENT_BUS).addSubscribers(await container.getAllAsync(ASYNC_EVENT_LISTENER));
        await trackAt(SENT_AT, EXPIRES_AT);
        moveClockTo(container, DISPUTE_AT);

        await fakeScheduler(container).tick();
        await flushChecks();

        expect([await deliveryStatus(container), fakeScheduler(container).activeIntervals()]).toEqual([
            DeliveryStatus.DISPUTED,
            [],
        ]);
    });

    it("Should wait for a deadline twelve hours away", async () => {
        await givenDelivery(container, { offers: [] });
        const disputes = disputeTimes(container);
        await trackAt(SENT_AT, TWELVE_HOURS_LATER);

        await tickUntil(container, TWELVE_HOURS_LATER);

        expect(disputes.map((time) => time >= TWELVE_HOURS_DISPUTE_AT && time < TWELVE_HOURS_LATER)).toEqual([true]);
    });

    it("Should accept an offer that arrives just before the dispute", async () => {
        await givenDelivery(container);
        spyOnOffers().mockResolvedValueOnce([]);
        const acceptSpy = jest.spyOn(container.get(OFFER_ACCEPTANCE_GATEWAY), "accept");
        const disputeSpy = spyOnDispute();
        await trackAt(SENT_AT, EXPIRES_AT);
        moveClockTo(container, DISPUTE_AT);

        await fakeScheduler(container).tick();

        expect([acceptSpy.mock.calls.length, disputeSpy.mock.calls.length]).toEqual([1, 0]);
    });

    it("Should check once and dispute at once when it resumes near the deadline", async () => {
        await givenDelivery(container, { offers: [] });
        const listSpy = spyOnOffers();

        await trackAt(NEAR_DEADLINE, EXPIRES_AT);

        expect([listSpy.mock.calls.length, await deliveryStatus(container)]).toEqual([1, DeliveryStatus.DISPUTED]);
    });

    it("Should take the newest deadline of a trade it already tracks", async () => {
        await givenDelivery(container, { offers: [] });
        await trackAt(SENT_AT, TWELVE_HOURS_LATER);
        await startTracking(container, sentTrade(EXPIRES_AT));
        moveClockTo(container, DISPUTE_AT);

        await fakeScheduler(container).tick();

        expect(await deliveryStatus(container)).toBe(DeliveryStatus.DISPUTED);
    });

    it("Should keep the known deadline when a later message brings none", async () => {
        await givenDelivery(container, { offers: [] });
        await trackAt(SENT_AT, TWELVE_HOURS_LATER);
        await startTracking(container, sentTrade());
        moveClockTo(container, EXPIRES_AT);

        await fakeScheduler(container).tick();

        expect(await deliveryStatus(container)).toBe(DeliveryStatus.AWAITING_OFFER);
    });

    describe("without a deadline", () => {
        it.each([
            { moment: "before", time: FALLBACK_DISPUTE_AT - ONE_MS, status: DeliveryStatus.AWAITING_OFFER },
            { moment: "at", time: FALLBACK_DISPUTE_AT, status: DeliveryStatus.DISPUTED },
        ])("Should be $status $moment 25 minutes after the send", async ({ time, status }) => {
            await givenDelivery(container, { offers: [] });
            await trackAt(SENT_AT);
            moveClockTo(container, time);

            await fakeScheduler(container).tick();

            expect(await deliveryStatus(container)).toBe(status);
        });

        it("Should still dispute a trade it resumes long after the send", async () => {
            await givenDelivery(container, { offers: [] });

            await trackAt(NEXT_DAY);

            expect(await deliveryStatus(container)).toBe(DeliveryStatus.DISPUTED);
        });

        it("Should count from now when the sent time lies in the future", async () => {
            await givenDelivery(container, { offers: [] });
            moveClockTo(container, SENT_AT);
            await startTracking(container, trackedDelivery({ sentAt: NEXT_DAY }));
            moveClockTo(container, FALLBACK_DISPUTE_AT);

            await fakeScheduler(container).tick();

            expect(await deliveryStatus(container)).toBe(DeliveryStatus.DISPUTED);
        });
    });

    describe("when steam can't be read", () => {
        it.each([STEAM_DOWN, RATE_LIMITED])("Should still dispute after a last check fails with %s", async (error) => {
            await givenDelivery(container);
            spyOnOffers().mockRejectedValue(error);
            const disputes = disputeTimes(container);
            await trackAt(SENT_AT, EXPIRES_AT);

            await tickUntil(container, EXPIRES_AT);

            expect([disputes.length, disputes[0] < EXPIRES_AT]).toEqual([1, true]);
        });

        it("Should check once more at dispute time even while backing off", async () => {
            await givenDelivery(container, { offers: [] });
            await trackAt(SENT_AT, EXPIRES_AT);
            const listSpy = spyOnOffers().mockRejectedValue(RATE_LIMITED);
            moveClockTo(container, DISPUTE_AT - ONE_MS);
            await fakeScheduler(container).tick();
            moveClockTo(container, DISPUTE_AT);

            await fakeScheduler(container).tick();

            expect(listSpy).toHaveBeenCalledTimes(2);
        });

        it("Should respect the back off of its last check while it retries the dispute", async () => {
            await givenDelivery(container, { offers: [] });
            await trackAt(SENT_AT, EXPIRES_AT);
            const listSpy = spyOnOffers().mockRejectedValue(RATE_LIMITED);
            const disputeSpy = spyOnDispute().mockRejectedValue(DISPUTE_REFUSED);
            moveClockTo(container, DISPUTE_AT);
            await fakeScheduler(container).tick();

            await fakeScheduler(container).tick();

            expect([listSpy.mock.calls.length, disputeSpy.mock.calls.length]).toEqual([1, 2]);
        });

        it("Should dispute while an older check is still running", async () => {
            await givenDelivery(container);
            spyOnOffers().mockReturnValue(new Promise(() => {}));
            await trackAt(SENT_AT, EXPIRES_AT);
            moveClockTo(container, DISPUTE_AT);

            await fakeScheduler(container).tick();

            expect(await deliveryStatus(container)).toBe(DeliveryStatus.DISPUTED);
        });
    });

    describe("when the dispute fails", () => {
        it("Should dispute again at the next check", async () => {
            await givenDelivery(container, { offers: [] });
            spyOnDispute().mockRejectedValueOnce(DISPUTE_REFUSED);
            await trackAt(SENT_AT, EXPIRES_AT);
            moveClockTo(container, DISPUTE_AT);
            await fakeScheduler(container).tick();

            await fakeScheduler(container).tick();

            expect(await deliveryStatus(container)).toBe(DeliveryStatus.DISPUTED);
        });

        it("Should never send two disputes at the same time", async () => {
            await givenDelivery(container, { offers: [] });
            const disputeSpy = spyOnDispute().mockReturnValue(new Promise(() => {}));
            await trackAt(NEAR_DEADLINE, EXPIRES_AT);

            await fakeScheduler(container).tick();

            expect(disputeSpy).toHaveBeenCalledTimes(1);
        });

        it("Should stop at the deadline", async () => {
            await givenDelivery(container, { offers: [] });
            const disputeSpy = spyOnDispute().mockRejectedValue(DISPUTE_REFUSED);
            await trackAt(NEAR_DEADLINE, EXPIRES_AT);
            moveClockTo(container, EXPIRES_AT);

            await fakeScheduler(container).tick();

            expect([disputeSpy.mock.calls.length, fakeScheduler(container).activeIntervals()]).toEqual([1, []]);
        });
    });

    describe("alerts", () => {
        it("Should alert that the dispute was opened", async () => {
            await givenDelivery(container, { offers: [] });

            await trackAt(NEAR_DEADLINE, EXPIRES_AT);

            expect(logged(container).entriesOf(DELIVERY_LOG_EVENTS.DISPUTED)).toEqual([
                expect.objectContaining({ level: "error", fields: expect.objectContaining(ALERT_FIELDS) }),
            ]);
        });

        it("Should alert that the dispute failed", async () => {
            await givenDelivery(container, { offers: [] });
            spyOnDispute().mockRejectedValue(DISPUTE_REFUSED);

            await trackAt(NEAR_DEADLINE, EXPIRES_AT);

            expect(logged(container).entriesOf(DELIVERY_LOG_EVENTS.DISPUTE_FAILED)).toEqual([
                expect.objectContaining({
                    level: "error",
                    fields: expect.objectContaining(ALERT_FIELDS),
                    error: DISPUTE_REFUSED,
                }),
            ]);
        });

        it("Should alert once when the deadline passed with neither the item nor a dispute", async () => {
            await givenDelivery(container, { offers: [] });

            await trackAt(AFTER_DEADLINE, EXPIRES_AT);
            await fakeScheduler(container).tick();

            expect(logged(container).entriesOf(DELIVERY_LOG_EVENTS.DEADLINE_PASSED)).toEqual([
                expect.objectContaining({ level: "error", fields: expect.objectContaining(ALERT_FIELDS) }),
            ]);
        });
    });
});
