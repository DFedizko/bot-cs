import { IntegrationEvent } from "@/packages/building-blocks/integration-event";

export type DepositCreditedPayload = {
    accountId: number;
    depositId: number;
    coinValue: number | null;
    reportedAt?: number | null;
};

export class DepositCreditedEvent extends IntegrationEvent<DepositCreditedPayload> {
    static readonly EVENT_NAME = "deposit_credited";

    constructor(payload: DepositCreditedPayload) {
        super({ name: DepositCreditedEvent.EVENT_NAME, payload });
    }
}
