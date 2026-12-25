import { logged } from "@/__builders__/logged.builder";
import { DELIVERY_LOG_EVENTS } from "@/contexts/delivery/application/delivery.log-events";
import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import {
    DELIVERY_JOURNAL,
    DELIVERY_TRACKERS,
    TRACK_DELIVERY_HANDLER,
} from "@/contexts/delivery/external/di/delivery.identifiers";
import { TrackDeliveryCommand } from "@/contexts/delivery/application/track-delivery/track-delivery.command";
import { DeliveryNotFoundError } from "@/contexts/delivery/domain/delivery/errors/delivery-not-found.error";
import { acceptedDelivery, TRADE_ID } from "@/contexts/delivery/domain/__builders__/delivery.builder";
import { OFFER_ID } from "@/contexts/delivery/domain/__builders__/received-offer.builder";
import { givenDelivery } from "../__builders__/delivery-scenario.builder";
import { fakeScheduler, trackedDelivery } from "../../__builders__/tracking.builder";

const SENT_AT = Date.parse("2026-11-10T10:00:00Z");
const DEADLINE = "2026-11-10T10:31:04.000Z";
const EXPIRES_AT = Date.parse(DEADLINE);

let container: Container;

describe("TrackDeliveryCommandHandler", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should track a delivery awaiting its offer by account and trade", async () => {
        await givenDelivery(container);
        const trackSpy = jest.spyOn(container.get(DELIVERY_TRACKERS), "track");

        await container.get(TRACK_DELIVERY_HANDLER).handle(new TrackDeliveryCommand(TRADE_ID));

        expect(trackSpy).toHaveBeenCalledWith(trackedDelivery());
    });

    it("Should open the delivery's journal when its tracking starts", async () => {
        await givenDelivery(container);
        const startedSpy = jest.spyOn(container.get(DELIVERY_JOURNAL), "started");

        await container.get(TRACK_DELIVERY_HANDLER).handle(new TrackDeliveryCommand(TRADE_ID));

        expect(startedSpy).toHaveBeenCalledWith(TRADE_ID);
    });

    it("Should keep one tracker when the same delivery is tracked twice", async () => {
        await givenDelivery(container);
        const handler = container.get(TRACK_DELIVERY_HANDLER);
        await handler.handle(new TrackDeliveryCommand(TRADE_ID));

        await handler.handle(new TrackDeliveryCommand(TRADE_ID));

        expect(fakeScheduler(container).activeIntervals()).toHaveLength(1);
    });

    it("Should not track a delivery whose offer was already accepted", async () => {
        await givenDelivery(container, { tracked: acceptedDelivery(OFFER_ID, false) });

        await container.get(TRACK_DELIVERY_HANDLER).handle(new TrackDeliveryCommand(TRADE_ID));

        expect(fakeScheduler(container).activeIntervals()).toEqual([]);
    });

    it("Should log that the delivery is tracked", async () => {
        await givenDelivery(container);

        await container.get(TRACK_DELIVERY_HANDLER).handle(new TrackDeliveryCommand(TRADE_ID));

        expect(logged(container).entriesOf(DELIVERY_LOG_EVENTS.TRACKING)).toEqual([
            expect.objectContaining({ level: "info", fields: expect.objectContaining({ tradeId: TRADE_ID }) }),
        ]);
    });

    it("Should track it until the trade's deadline and log it", async () => {
        await givenDelivery(container);
        const trackSpy = jest.spyOn(container.get(DELIVERY_TRACKERS), "track");

        await container.get(TRACK_DELIVERY_HANDLER).handle(new TrackDeliveryCommand(TRADE_ID, SENT_AT, EXPIRES_AT));

        expect([trackSpy.mock.calls[0][0], logged(container).entriesOf(DELIVERY_LOG_EVENTS.TRACKING)]).toEqual([
            trackedDelivery({ sentAt: SENT_AT, expiresAt: EXPIRES_AT }),
            [expect.objectContaining({ fields: expect.objectContaining({ deadline: DEADLINE }) })],
        ]);
    });

    it("Should refuse to track an unknown delivery", async () => {
        const track = container.get(TRACK_DELIVERY_HANDLER).handle(new TrackDeliveryCommand(TRADE_ID));

        await expect(track).rejects.toThrow(DeliveryNotFoundError);
    });
});
