import { DepositCreditedEvent } from "@/contexts/shared-kernel/events/deposit-credited.event";
import { IntegrationEvent } from "@/packages/building-blocks/integration-event";

const PAYLOAD = { accountId: 303119, depositId: 370209840, coinValue: 326, reportedAt: null };

describe("DepositCreditedEvent", () => {
    it("Should be named deposit_credited", () => {
        const event = new DepositCreditedEvent({ ...PAYLOAD });

        expect(event.name).toBe("deposit_credited");
    });

    it("Should carry the account, the deposit and its coin value", () => {
        const event = new DepositCreditedEvent({ ...PAYLOAD });

        expect(event.payload).toEqual(PAYLOAD);
    });

    it("Should carry no value when CSGOEmpire sent none", () => {
        const event = new DepositCreditedEvent({ ...PAYLOAD, coinValue: null });

        expect(event.payload.coinValue).toBeNull();
    });

    it("Should be an integration event", () => {
        const event = new DepositCreditedEvent({ ...PAYLOAD });

        expect(event).toBeInstanceOf(IntegrationEvent);
    });

    it("Should freeze its payload", () => {
        const event = new DepositCreditedEvent({ ...PAYLOAD });

        expect(Object.isFrozen(event.payload)).toBe(true);
    });
});
