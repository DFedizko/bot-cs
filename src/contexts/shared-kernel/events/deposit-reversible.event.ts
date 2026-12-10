import { IntegrationEvent } from "@/packages/building-blocks/integration-event";

export type DepositReversiblePayload = {
    accountId: number;
    depositId: number;
    reversalWindowEndsAt: number | null;
    reportedAt: number | null;
};

export class DepositReversibleEvent extends IntegrationEvent<DepositReversiblePayload> {
    static readonly EVENT_NAME = "deposit_reversible";

    constructor(payload: DepositReversiblePayload) {
        super({ name: DepositReversibleEvent.EVENT_NAME, payload });
    }
}
