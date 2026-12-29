import { itemDetails } from "@/contexts/shared-kernel/domain/__builders__/item-details.builder";
import { PurchaseConfirmedEvent } from "@/contexts/shared-kernel/events/purchase-confirmed.event";
import { IntegrationEvent } from "@/packages/building-blocks/integration-event";

const PAYLOAD = {
    accountId: 303119,
    purchaseId: 900000017,
    depositId: 900000005,
    marketHashName: "AK-47 | Redline (Field-Tested)",
    priceCents: 1000,
    recommendedPriceCents: 1050,
    wearFloat: 0.2531,
    itemDetails: itemDetails(),
    reportedAt: null,
};

describe("PurchaseConfirmedEvent", () => {
    it("Should be named purchase_confirmed", () => {
        const event = new PurchaseConfirmedEvent({ ...PAYLOAD });

        expect(event.name).toBe("purchase_confirmed");
    });

    it("Should carry its payload", () => {
        const event = new PurchaseConfirmedEvent({ ...PAYLOAD });

        expect(event.payload).toEqual(PAYLOAD);
    });

    it("Should be an integration event", () => {
        const event = new PurchaseConfirmedEvent({ ...PAYLOAD });

        expect(event).toBeInstanceOf(IntegrationEvent);
    });

    it("Should freeze its payload", () => {
        const event = new PurchaseConfirmedEvent({ ...PAYLOAD });

        expect(Object.isFrozen(event.payload)).toBe(true);
    });
});
