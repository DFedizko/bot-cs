import { PurchaseAttemptedEvent } from "@/contexts/shared-kernel/events/purchase-attempted.event";
import { PurchaseAttemptKind } from "@/contexts/shared-kernel/events/purchase-attempt-kind";
import { IntegrationEvent } from "@/packages/building-blocks/integration-event";

const PAYLOAD = { accountId: 7100001, depositId: 370000141, kind: PurchaseAttemptKind.BID, valueCents: 1236 };

describe("PurchaseAttemptedEvent", () => {
    it("Should be named purchase_attempted", () => {
        const event = new PurchaseAttemptedEvent({ ...PAYLOAD });

        expect(event.name).toBe("purchase_attempted");
    });

    it("Should carry its payload", () => {
        const event = new PurchaseAttemptedEvent({ ...PAYLOAD });

        expect(event.payload).toEqual(PAYLOAD);
    });

    it("Should be an integration event", () => {
        const event = new PurchaseAttemptedEvent({ ...PAYLOAD });

        expect(event).toBeInstanceOf(IntegrationEvent);
    });
});
