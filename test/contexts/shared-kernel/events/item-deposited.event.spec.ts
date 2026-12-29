import { ItemDepositedEvent } from "@/contexts/shared-kernel/events/item-deposited.event";
import { IntegrationEvent } from "@/packages/building-blocks/integration-event";

const PAYLOAD = {
    accountId: 303119,
    depositId: 900000001,
    assetId: "90000000101",
    marketHashName: "AK-47 | Redline (Field-Tested)",
    priceCents: 1200,
    recommendedCents: 1180,
    reportedAt: null,
};

describe("ItemDepositedEvent", () => {
    it("Should be named item_deposited", () => {
        const event = new ItemDepositedEvent({ ...PAYLOAD });

        expect(event.name).toBe("item_deposited");
    });

    it("Should carry its payload", () => {
        const event = new ItemDepositedEvent({ ...PAYLOAD });

        expect(event.payload).toEqual(PAYLOAD);
    });

    it("Should be an integration event", () => {
        const event = new ItemDepositedEvent({ ...PAYLOAD });

        expect(event).toBeInstanceOf(IntegrationEvent);
    });

    it("Should freeze its payload", () => {
        const event = new ItemDepositedEvent({ ...PAYLOAD });

        expect(Object.isFrozen(event.payload)).toBe(true);
    });
});
