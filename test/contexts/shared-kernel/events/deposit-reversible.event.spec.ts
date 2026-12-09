import { DepositReversibleEvent } from "@/contexts/shared-kernel/events/deposit-reversible.event";
import { IntegrationEvent } from "@/packages/building-blocks/integration-event";

const PAYLOAD = { accountId: 303119, depositId: 370209840, reversalWindowEndsAt: null, reportedAt: null };

describe("DepositReversibleEvent", () => {
    it("Should be named deposit_reversible", () => {
        const event = new DepositReversibleEvent({ ...PAYLOAD });

        expect(event.name).toBe("deposit_reversible");
    });

    it("Should carry its payload", () => {
        const event = new DepositReversibleEvent({ ...PAYLOAD });

        expect(event.payload).toEqual(PAYLOAD);
    });

    it("Should be an integration event", () => {
        const event = new DepositReversibleEvent({ ...PAYLOAD });

        expect(event).toBeInstanceOf(IntegrationEvent);
    });

    it("Should freeze its payload", () => {
        const event = new DepositReversibleEvent({ ...PAYLOAD });

        expect(Object.isFrozen(event.payload)).toBe(true);
    });
});
