import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { DeliveryProgressedEvent } from "@/contexts/shared-kernel/events/delivery-progressed.event";
import {
    DeliveryDisputedEvent,
    DeliveryFailedEvent,
    DeliveryFailureReason,
    TradeOfferAcceptedEvent,
} from "@/contexts/delivery";
import { OnDeliveryChangedAnnounceProgress } from "@/contexts/delivery/application/announce-delivery-progress/on-delivery-changed-announce-progress";
import { TradeId } from "@/contexts/delivery/domain/delivery/trade-id";
import type { DeliveryIdentity } from "@/contexts/delivery";
import type { Event } from "@/packages/building-blocks/event";
import { ASYNC_EVENT_BUS, ASYNC_EVENT_LISTENER } from "@/packages/external/di/packages.identifiers";

const TRADE_ID = 7001;
const IDENTITY = { tradeId: TRADE_ID, tradeOfferId: 8001, accountId: 303119 };
const ID = new TradeId(TRADE_ID);

let container: Container;

describe("OnDeliveryChangedAnnounceProgress", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it.each<[string, Event<DeliveryIdentity>]>([
        ["offer_accepted", new TradeOfferAcceptedEvent(ID, { ...IDENTITY, offerId: "9", needsConfirmation: true })],
        ["disputed", new DeliveryDisputedEvent(ID, IDENTITY)],
        ["failed", new DeliveryFailedEvent(ID, { ...IDENTITY, reason: DeliveryFailureReason.TRADE_HOLD })],
    ])("Should announce the step %s of a purchase", async (step, event) => {
        const publish = jest.spyOn(container.get(ASYNC_EVENT_BUS), "publish").mockResolvedValue();
        const listeners = await container.getAllAsync(ASYNC_EVENT_LISTENER);

        const announcers = listeners.filter((listener) => listener instanceof OnDeliveryChangedAnnounceProgress);
        await announcers.find((listener) => listener.subscribedTo() === event.name)?.on(event);

        const [[[announced]]] = publish.mock.calls as unknown as [[[DeliveryProgressedEvent]]];
        const progress = { accountId: IDENTITY.accountId, purchaseId: TRADE_ID, step };
        expect(announced.payload).toEqual({ ...progress, at: event.ocurredAt.getTime() } as typeof announced.payload);
    });
});
