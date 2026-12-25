import { logged } from "@/__builders__/logged.builder";
import { DELIVERY_LOG_EVENTS } from "@/contexts/delivery/application/delivery.log-events";
import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { ASYNC_EVENT_BUS } from "@/packages/external/di/packages.identifiers";
import { PurchaseOutcome } from "@/contexts/shared-kernel/events/purchase-outcome";
import {
    CSG_DELIVERY_HTTP,
    CSG_TRADES,
    MARK_RECEIVED_HANDLER,
} from "@/contexts/delivery/external/di/delivery.identifiers";
import { MarkDeliveryReceivedCommand } from "@/contexts/delivery/application/mark-delivery-received/mark-delivery-received.command";
import { DeliveryStatus } from "@/contexts/delivery/domain/delivery/delivery-status";
import { DeliveryNotFoundError } from "@/contexts/delivery/domain/delivery/errors/delivery-not-found.error";
import { DeliveryReceivedEvent } from "@/contexts/delivery/domain/delivery/events/delivery-received.event";
import {
    acceptedDelivery,
    confirmedDelivery,
    receivedDelivery,
    TRADE_ID,
    TRADE_OFFER_ID,
} from "@/contexts/delivery/domain/__builders__/delivery.builder";
import { ItemReceivedEvent } from "@/contexts/shared-kernel/events/item-received.event";
import { ACCOUNT_ID } from "@/contexts/delivery/domain/__builders__/delivery.builder";
import { OFFER_ID } from "@/contexts/delivery/domain/__builders__/received-offer.builder";
import { givenDelivery, publishedNames } from "../__builders__/delivery-scenario.builder";

const markDeliveryReceived = (container: Container): Promise<void> =>
    container.get(MARK_RECEIVED_HANDLER).handle(new MarkDeliveryReceivedCommand(TRADE_ID));

const EMPIRE_DOWN = "HTTP error 503";

let container: Container;

describe("MarkDeliveryReceivedCommandHandler", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should mark the trade offer as received on csgoempire", async () => {
        await givenDelivery(container, { tracked: confirmedDelivery(OFFER_ID) });
        const markSpy = jest.spyOn(container.get(CSG_DELIVERY_HTTP), "markAsReceived");

        await markDeliveryReceived(container);

        expect(markSpy).toHaveBeenCalledWith({ tradeoffer_id: TRADE_OFFER_ID });
    });

    it("Should record the delivery as received", async () => {
        const tracked = await givenDelivery(container, { tracked: confirmedDelivery(OFFER_ID) });

        await markDeliveryReceived(container);

        expect(tracked.getStatus()).toBe(DeliveryStatus.RECEIVED);
    });

    it("Should publish the delivery received event", async () => {
        await givenDelivery(container, { tracked: confirmedDelivery(OFFER_ID) });
        const publishSpy = jest.spyOn(container.get(ASYNC_EVENT_BUS), "publish");

        await markDeliveryReceived(container);

        expect(publishedNames(publishSpy)).toEqual([DeliveryReceivedEvent.EVENT_NAME, ItemReceivedEvent.EVENT_NAME]);
    });

    it("Should publish that the bought item arrived, with no trade lock end it could know", async () => {
        await givenDelivery(container, { tracked: confirmedDelivery(OFFER_ID) });
        const publishSpy = jest.spyOn(container.get(ASYNC_EVENT_BUS), "publish");

        await markDeliveryReceived(container);

        expect(publishSpy.mock.calls.flatMap(([events]) => events)).toContainEqual(
            expect.objectContaining({
                name: ItemReceivedEvent.EVENT_NAME,
                payload: { accountId: ACCOUNT_ID, purchaseId: TRADE_ID, tradeLockEndsAt: null },
            }),
        );
    });

    it("Should log the received delivery", async () => {
        await givenDelivery(container, { tracked: confirmedDelivery(OFFER_ID) });

        await markDeliveryReceived(container);

        expect(logged(container).entriesOf(DELIVERY_LOG_EVENTS.RECEIVED)).toEqual([
            { level: "info", event: DELIVERY_LOG_EVENTS.RECEIVED, fields: { tradeId: TRADE_ID } },
        ]);
    });

    it("Should mark as received on a second run after a failed one", async () => {
        const tracked = await givenDelivery(container, { tracked: confirmedDelivery(OFFER_ID) });
        jest.spyOn(container.get(CSG_DELIVERY_HTTP), "markAsReceived").mockRejectedValueOnce(new Error(EMPIRE_DOWN));
        await expect(markDeliveryReceived(container)).rejects.toThrow(EMPIRE_DOWN);

        await markDeliveryReceived(container);

        expect(tracked.getStatus()).toBe(DeliveryStatus.RECEIVED);
    });

    it("Should not tell it twice when the first call worked and only its reply was lost", async () => {
        const tracked = await givenDelivery(container, { tracked: confirmedDelivery(OFFER_ID) });
        const http = container.get(CSG_DELIVERY_HTTP);
        const markAsReceived = http.markAsReceived.bind(http);
        const markSpy = jest.spyOn(http, "markAsReceived").mockImplementationOnce(async (request) => {
            await markAsReceived(request);
            throw new Error(EMPIRE_DOWN);
        });
        await expect(markDeliveryReceived(container)).rejects.toThrow(EMPIRE_DOWN);

        await markDeliveryReceived(container);

        expect(markSpy).toHaveBeenCalledTimes(1);
        expect(tracked.getStatus()).toBe(DeliveryStatus.RECEIVED);
    });

    it("Should not tell it again while the first call waits for its reply", async () => {
        await givenDelivery(container, { tracked: confirmedDelivery(OFFER_ID) });
        const reply = Promise.withResolvers<{ success: true }>();
        const markSpy = jest.spyOn(container.get(CSG_DELIVERY_HTTP), "markAsReceived").mockReturnValue(reply.promise);
        const first = markDeliveryReceived(container);

        await markDeliveryReceived(container);
        reply.resolve({ success: true });
        await first;

        expect(markSpy).toHaveBeenCalledTimes(1);
    });

    it("Should give up when the marketplace cancelled the purchase meanwhile", async () => {
        const tracked = await givenDelivery(container, { tracked: confirmedDelivery(OFFER_ID) });
        const markSpy = jest.spyOn(container.get(CSG_DELIVERY_HTTP), "markAsReceived");
        markSpy.mockRejectedValueOnce(new Error(EMPIRE_DOWN));
        await expect(markDeliveryReceived(container)).rejects.toThrow(EMPIRE_DOWN);
        jest.spyOn(container.get(CSG_TRADES), "findOutcome").mockResolvedValue(PurchaseOutcome.CANCELLED);

        await markDeliveryReceived(container);

        expect(markSpy).toHaveBeenCalledTimes(1);
        expect([tracked.getStatus(), tracked.canBeMarkedReceived()]).toEqual([DeliveryStatus.CONFIRMED, false]);
    });

    it.each([
        { status: "not confirmed yet", build: () => acceptedDelivery(OFFER_ID, true) },
        { status: "already received", build: () => receivedDelivery(OFFER_ID) },
    ])("Should not mark a delivery $status", async ({ build }) => {
        await givenDelivery(container, { tracked: build() });
        const markSpy = jest.spyOn(container.get(CSG_DELIVERY_HTTP), "markAsReceived");

        await markDeliveryReceived(container);

        expect(markSpy).not.toHaveBeenCalled();
    });

    it("Should fail for an unknown delivery", async () => {
        await expect(markDeliveryReceived(container)).rejects.toThrow(DeliveryNotFoundError);
    });
});
