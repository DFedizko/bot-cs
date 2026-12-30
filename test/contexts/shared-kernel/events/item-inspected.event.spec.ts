import { ItemInspectedEvent } from "@/contexts/shared-kernel/events/item-inspected.event";
import { IntegrationEvent } from "@/packages/building-blocks/integration-event";

const PAYLOAD = { accountId: 303119, purchaseId: 900000017, patternNumber: 412, wearFloat: 0.25, paintIndex: null };

describe("ItemInspectedEvent", () => {
    it("Should be an integration event named item_inspected", () => {
        const event = new ItemInspectedEvent({ ...PAYLOAD });

        expect(event).toBeInstanceOf(IntegrationEvent);
        expect(event.name).toBe("item_inspected");
    });

    it("Should carry its payload", () => {
        const event = new ItemInspectedEvent({ ...PAYLOAD });

        expect(event.payload).toEqual(PAYLOAD);
    });
});
