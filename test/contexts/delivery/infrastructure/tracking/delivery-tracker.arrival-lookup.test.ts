import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { CSG_DELIVERY_HTTP, RECEIVED_OFFERS_GATEWAY } from "@/contexts/delivery/external/di/delivery.identifiers";
import { givenDelivery } from "../../application/__builders__/delivery-scenario.builder";
import {
    disputeTimes,
    flushChecks,
    moveClockTo,
    startTracking,
    tickUntil,
    trackedDelivery,
} from "../../__builders__/tracking.builder";

const SENT_AT = Date.parse("2026-11-10T10:00:00Z");
const EXPIRES_AT = Date.parse("2026-11-10T10:40:00Z");
const DISPUTE_AT = Date.parse("2026-11-10T10:35:00Z");
const CHECK_INTERVAL_MS = 45_000;
const STEAM_DOWN = new Error("ECONNRESET");

const spyOnLookup = () => jest.spyOn(container.get(RECEIVED_OFFERS_GATEWAY), "listAcceptedSince");
const trackAtDisputeTime = async (): Promise<void> => {
    moveClockTo(container, DISPUTE_AT);
    await startTracking(container, trackedDelivery({ sentAt: SENT_AT, expiresAt: EXPIRES_AT }));
};

let container: Container;

describe("DeliveryTracker asking steam whether the item arrived", () => {
    beforeEach(async () => {
        container = testContainer();
        await givenDelivery(container, { offers: [] });
    });

    it("Should still dispute before the deadline when it fails once", async () => {
        spyOnLookup().mockRejectedValueOnce(STEAM_DOWN);
        const times = disputeTimes(container);
        await trackAtDisputeTime();

        await tickUntil(container, EXPIRES_AT);

        expect(times).toEqual([DISPUTE_AT + CHECK_INTERVAL_MS]);
    });

    it("Should leave time for two more questions when the check hangs and the first one fails", async () => {
        jest.spyOn(container.get(RECEIVED_OFFERS_GATEWAY), "listReceivedActive").mockReturnValue(new Promise(() => {}));
        spyOnLookup().mockRejectedValueOnce(STEAM_DOWN);
        const times = disputeTimes(container);
        await trackAtDisputeTime();

        await tickUntil(container, EXPIRES_AT);

        expect(EXPIRES_AT - times[0]).toBeGreaterThanOrEqual(CHECK_INTERVAL_MS * 2);
    });

    it("Should dispute once when a slow answer comes after more checks", async () => {
        const answer = Promise.withResolvers<[]>();
        const lookupSpy = spyOnLookup().mockReturnValue(answer.promise);
        const disputeSpy = jest.spyOn(container.get(CSG_DELIVERY_HTTP), "disputeTrade");
        await trackAtDisputeTime();
        await tickUntil(container, DISPUTE_AT + CHECK_INTERVAL_MS * 2);

        answer.resolve([]);
        await flushChecks();

        expect([lookupSpy.mock.calls.length, disputeSpy.mock.calls.length]).toEqual([1, 1]);
    });
});
