import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { logged } from "@/__builders__/logged.builder";
import { DELIVERY_LOG_EVENTS } from "@/contexts/delivery/application/delivery.log-events";
import {
    CSG_DELIVERY_HTTP,
    DELIVERY_JOURNAL,
    RECEIVED_OFFERS_GATEWAY,
    TRACKING_OPTIONS,
} from "@/contexts/delivery/external/di/delivery.identifiers";
import { DeliveryStatus } from "@/contexts/delivery/domain/delivery/delivery-status";
import { TRADE_ID } from "@/contexts/delivery/domain/__builders__/delivery.builder";
import { givenDelivery } from "../../application/__builders__/delivery-scenario.builder";
import {
    deliveryStatus,
    fakeClock,
    fakeScheduler,
    startTracking,
    trackedDelivery,
} from "../../__builders__/tracking.builder";

const DISPUTE_REFUSED = new Error("HTTP error 400");
const RATE_LIMITED = new Error("HTTP error 429 Too Many Requests");
const ONE_MS = 1;
const STEAM_DOWN = new Error("ECONNRESET");
const CONCURRENT_TICKS = 2;

let container: Container;

describe("DeliveryTracker", () => {
    beforeEach(() => {
        container = testContainer();
    });

    describe("when the max wait passes", () => {
        it("Should dispute the delivery", async () => {
            await givenDelivery(container, { offers: [] });
            await startTracking(container);
            fakeClock(container).advance(container.get(TRACKING_OPTIONS).maxWaitMs);

            await fakeScheduler(container).tick();

            expect(await deliveryStatus(container)).toBe(DeliveryStatus.DISPUTED);
        });

        it("Should stop tracking the delivery", async () => {
            await givenDelivery(container, { offers: [] });
            await startTracking(container);
            fakeClock(container).advance(container.get(TRACKING_OPTIONS).maxWaitMs);

            await fakeScheduler(container).tick();

            expect(fakeScheduler(container).activeIntervals()).toEqual([]);
        });

        it("Should stop tracking even when the dispute fails, so it is never retried forever", async () => {
            await givenDelivery(container, { offers: [] });
            jest.spyOn(container.get(CSG_DELIVERY_HTTP), "disputeTrade").mockRejectedValue(DISPUTE_REFUSED);
            await startTracking(container);
            fakeClock(container).advance(container.get(TRACKING_OPTIONS).maxWaitMs);

            await fakeScheduler(container).tick();

            expect(fakeScheduler(container).activeIntervals()).toEqual([]);
        });

        it("Should log a failed dispute so it can be done by hand", async () => {
            await givenDelivery(container, { offers: [] });
            jest.spyOn(container.get(CSG_DELIVERY_HTTP), "disputeTrade").mockRejectedValue(DISPUTE_REFUSED);
            await startTracking(container);
            fakeClock(container).advance(container.get(TRACKING_OPTIONS).maxWaitMs);

            await fakeScheduler(container).tick();

            expect(logged(container).entriesOf(DELIVERY_LOG_EVENTS.DISPUTE_FAILED)).toEqual([
                expect.objectContaining({ level: "error", fields: { tradeId: TRADE_ID }, error: DISPUTE_REFUSED }),
            ]);
        });

        it("Should count the max wait from when csgoempire sent the trade", async () => {
            await givenDelivery(container, { offers: [] });
            const { maxWaitMs } = container.get(TRACKING_OPTIONS);
            await startTracking(container, trackedDelivery({ sentAt: fakeClock(container).now() - maxWaitMs }));

            await fakeScheduler(container).tick();

            expect(await deliveryStatus(container)).toBe(DeliveryStatus.DISPUTED);
        });

        it("Should accept a right offer that is already there instead of disputing", async () => {
            await givenDelivery(container);
            const { maxWaitMs } = container.get(TRACKING_OPTIONS);
            await startTracking(container, trackedDelivery({ sentAt: fakeClock(container).now() - maxWaitMs }));

            await fakeScheduler(container).tick();

            expect(await deliveryStatus(container)).not.toBe(DeliveryStatus.DISPUTED);
        });

        it("Should not dispute while the last check of the offers fails", async () => {
            await givenDelivery(container);
            jest.spyOn(container.get(RECEIVED_OFFERS_GATEWAY), "listReceivedActive").mockRejectedValue(STEAM_DOWN);
            await startTracking(container);
            fakeClock(container).advance(container.get(TRACKING_OPTIONS).maxWaitMs);

            await fakeScheduler(container).tick();

            expect([await deliveryStatus(container), fakeScheduler(container).activeIntervals().length]).toEqual([
                DeliveryStatus.AWAITING_OFFER,
                1,
            ]);
        });

        it("Should not wait longer when the sent time lies in the future", async () => {
            await givenDelivery(container, { offers: [] });
            const { maxWaitMs } = container.get(TRACKING_OPTIONS);
            await startTracking(container, trackedDelivery({ sentAt: fakeClock(container).now() + maxWaitMs }));
            fakeClock(container).advance(maxWaitMs);

            await fakeScheduler(container).tick();

            expect(await deliveryStatus(container)).toBe(DeliveryStatus.DISPUTED);
        });

        it("Should not dispute before the max wait", async () => {
            await givenDelivery(container, { offers: [] });
            await startTracking(container);
            fakeClock(container).advance(container.get(TRACKING_OPTIONS).maxWaitMs - ONE_MS);

            await fakeScheduler(container).tick();

            expect(await deliveryStatus(container)).toBe(DeliveryStatus.AWAITING_OFFER);
        });
    });

    describe("when steam rate limits a check", () => {
        it("Should skip the checks while backing off", async () => {
            await givenDelivery(container);
            const listSpy = jest
                .spyOn(container.get(RECEIVED_OFFERS_GATEWAY), "listReceivedActive")
                .mockRejectedValue(RATE_LIMITED);
            await startTracking(container);
            await fakeScheduler(container).tick();
            fakeClock(container).advance(container.get(TRACKING_OPTIONS).checkIntervalMs);

            await fakeScheduler(container).tick();

            expect(listSpy).toHaveBeenCalledTimes(1);
        });

        it("Should check again once the back off is over", async () => {
            await givenDelivery(container);
            const listSpy = jest
                .spyOn(container.get(RECEIVED_OFFERS_GATEWAY), "listReceivedActive")
                .mockRejectedValue(RATE_LIMITED);
            await startTracking(container);
            await fakeScheduler(container).tick();
            fakeClock(container).advance(container.get(TRACKING_OPTIONS).maxBackoffMs);

            await fakeScheduler(container).tick();

            expect(listSpy).toHaveBeenCalledTimes(2);
        });

        it("Should double the back off after each rate limited check", async () => {
            await givenDelivery(container);
            const { checkIntervalMs } = container.get(TRACKING_OPTIONS);
            const listSpy = jest
                .spyOn(container.get(RECEIVED_OFFERS_GATEWAY), "listReceivedActive")
                .mockRejectedValue(RATE_LIMITED);
            await startTracking(container);
            await fakeScheduler(container).tick();
            fakeClock(container).advance(checkIntervalMs * 2);
            await fakeScheduler(container).tick();
            fakeClock(container).advance(checkIntervalMs * 2);

            await fakeScheduler(container).tick();

            expect(listSpy).toHaveBeenCalledTimes(2);
        });

        it("Should log the back off", async () => {
            await givenDelivery(container);
            jest.spyOn(container.get(RECEIVED_OFFERS_GATEWAY), "listReceivedActive").mockRejectedValue(RATE_LIMITED);
            await startTracking(container);

            await fakeScheduler(container).tick();

            expect(logged(container).entriesOf(DELIVERY_LOG_EVENTS.RATE_LIMITED)).toEqual([
                expect.objectContaining({
                    level: "warn",
                    fields: expect.objectContaining({ tradeId: TRADE_ID, rateLimits: 1 }),
                }),
            ]);
        });

        it("Should note the rate limit in the delivery's journal", async () => {
            await givenDelivery(container);
            jest.spyOn(container.get(RECEIVED_OFFERS_GATEWAY), "listReceivedActive").mockRejectedValue(RATE_LIMITED);
            const rateLimitedSpy = jest.spyOn(container.get(DELIVERY_JOURNAL), "rateLimited");
            await startTracking(container);

            await fakeScheduler(container).tick();

            expect(rateLimitedSpy).toHaveBeenCalledWith(TRADE_ID);
        });

        it("Should log each check it skips while backing off", async () => {
            await givenDelivery(container);
            jest.spyOn(container.get(RECEIVED_OFFERS_GATEWAY), "listReceivedActive").mockRejectedValue(RATE_LIMITED);
            await startTracking(container);
            await fakeScheduler(container).tick();
            fakeClock(container).advance(container.get(TRACKING_OPTIONS).checkIntervalMs);

            await fakeScheduler(container).tick();

            expect(logged(container).entriesOf(DELIVERY_LOG_EVENTS.CHECK_SKIPPED)).toContainEqual(
                expect.objectContaining({
                    level: "debug",
                    fields: expect.objectContaining({ tradeId: TRADE_ID, reason: "backing_off" }),
                }),
            );
        });
    });

    it("Should log a failed check and keep tracking", async () => {
        await givenDelivery(container);
        jest.spyOn(container.get(RECEIVED_OFFERS_GATEWAY), "listReceivedActive").mockRejectedValue(new Error("boom"));
        const checkFailedSpy = jest.spyOn(container.get(DELIVERY_JOURNAL), "checkFailed");
        await startTracking(container);

        await fakeScheduler(container).tick();

        expect([
            logged(container).entriesOf(DELIVERY_LOG_EVENTS.CHECK_FAILED),
            checkFailedSpy.mock.calls,
            fakeScheduler(container).activeIntervals().length,
        ]).toEqual([
            expect.arrayContaining([
                expect.objectContaining({ level: "warn", fields: { tradeId: TRADE_ID }, error: new Error("boom") }),
            ]),
            expect.arrayContaining([[TRADE_ID]]),
            1,
        ]);
    });

    it("Should log a check it skips because the last one is still running", async () => {
        await givenDelivery(container);
        await startTracking(container);

        await fakeScheduler(container).tick(CONCURRENT_TICKS);

        expect(logged(container).entriesOf(DELIVERY_LOG_EVENTS.CHECK_SKIPPED)).toContainEqual(
            expect.objectContaining({
                fields: expect.objectContaining({ tradeId: TRADE_ID, reason: "still_checking" }),
            }),
        );
    });
});
