import { ItemReceivedEvent } from "@/contexts/shared-kernel/events/item-received.event";
import { IntegrationEvent } from "@/packages/building-blocks/integration-event";

const PAYLOAD = { accountId: 303119, purchaseId: 391827364, tradeLockEndsAt: null };

describe("ItemReceivedEvent", () => {
    it("Should be named item_received", () => {
        const event = new ItemReceivedEvent({ ...PAYLOAD });

        expect(event.name).toBe("item_received");
    });

    it("Should carry its payload", () => {
        const event = new ItemReceivedEvent({ ...PAYLOAD });

        expect(event.payload).toEqual(PAYLOAD);
    });

    it("Should be an integration event", () => {
        const event = new ItemReceivedEvent({ ...PAYLOAD });

        expect(event).toBeInstanceOf(IntegrationEvent);
    });

    it("Should freeze its payload", () => {
        const event = new ItemReceivedEvent({ ...PAYLOAD });

        expect(Object.isFrozen(event.payload)).toBe(true);
    });
});
