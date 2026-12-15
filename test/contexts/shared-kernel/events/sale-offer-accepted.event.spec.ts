import { SaleOfferAcceptedEvent } from "@/contexts/shared-kernel/events/sale-offer-accepted.event";
import { IntegrationEvent } from "@/packages/building-blocks/integration-event";
import { saleOfferAccepted } from "./__mocks__/sale-events.mock";

describe("SaleOfferAcceptedEvent", () => {
    it("Should be named sale_offer_accepted", () => {
        const event = new SaleOfferAcceptedEvent(saleOfferAccepted());

        expect(event.name).toBe("sale_offer_accepted");
    });

    it("Should carry the accepted Steam offer of the sale and when Steam reported it", () => {
        const event = new SaleOfferAcceptedEvent(saleOfferAccepted());

        expect(event.payload).toEqual(saleOfferAccepted());
    });

    it("Should be an integration event", () => {
        const event = new SaleOfferAcceptedEvent(saleOfferAccepted());

        expect(event).toBeInstanceOf(IntegrationEvent);
    });

    it("Should freeze its payload", () => {
        const event = new SaleOfferAcceptedEvent(saleOfferAccepted());

        expect(Object.isFrozen(event.payload)).toBe(true);
    });
});
