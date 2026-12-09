import { DepositEndedEvent } from "@/contexts/shared-kernel/events/deposit-ended.event";
import { DepositEnding } from "@/contexts/shared-kernel/events/deposit-ending";
import { IntegrationEvent } from "@/packages/building-blocks/integration-event";

const PAYLOAD = { accountId: 303119, depositId: 370209840, ending: DepositEnding.REVERSED, reportedAt: null };

describe("DepositEndedEvent", () => {
    it("Should be named deposit_ended", () => {
        const event = new DepositEndedEvent({ ...PAYLOAD });

        expect(event.name).toBe("deposit_ended");
    });

    it("Should carry its payload", () => {
        const event = new DepositEndedEvent({ ...PAYLOAD });

        expect(event.payload).toEqual(PAYLOAD);
    });

    it("Should be an integration event", () => {
        const event = new DepositEndedEvent({ ...PAYLOAD });

        expect(event).toBeInstanceOf(IntegrationEvent);
    });

    it("Should freeze its payload", () => {
        const event = new DepositEndedEvent({ ...PAYLOAD });

        expect(Object.isFrozen(event.payload)).toBe(true);
    });
});
