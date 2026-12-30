import { TradeLockEndedEvent } from "@/contexts/shared-kernel/events/trade-lock-ended.event";
import { IntegrationEvent } from "@/packages/building-blocks/integration-event";

const PAYLOAD = { accountId: 303119, purchaseId: 900000017, steamOfferId: "9000000021" };

describe("TradeLockEndedEvent", () => {
    it("Should be an integration event named trade_lock_ended", () => {
        const event = new TradeLockEndedEvent({ ...PAYLOAD });

        expect(event).toBeInstanceOf(IntegrationEvent);
        expect(event.name).toBe("trade_lock_ended");
    });

    it("Should carry its payload", () => {
        const event = new TradeLockEndedEvent({ ...PAYLOAD });

        expect(event.payload).toEqual(PAYLOAD);
    });
});
