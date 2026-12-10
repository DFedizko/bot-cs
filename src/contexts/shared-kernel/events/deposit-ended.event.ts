import { IntegrationEvent } from "@/packages/building-blocks/integration-event";
import type { DepositEnding } from "./deposit-ending";

export type DepositEndedPayload = {
    accountId: number;
    depositId: number;
    ending: DepositEnding;
    reportedAt: number | null;
};

export class DepositEndedEvent extends IntegrationEvent<DepositEndedPayload> {
    static readonly EVENT_NAME = "deposit_ended";

    constructor(payload: DepositEndedPayload) {
        super({ name: DepositEndedEvent.EVENT_NAME, payload });
    }
}
