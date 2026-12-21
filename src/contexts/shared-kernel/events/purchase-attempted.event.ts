import { IntegrationEvent } from "@/packages/building-blocks/integration-event";

export type PurchaseAttemptedPayload = {
    accountId: number;
    depositId: number;
    bidCents: number | null;
};

export class PurchaseAttemptedEvent extends IntegrationEvent<PurchaseAttemptedPayload> {
    static readonly EVENT_NAME = "purchase_attempted";

    constructor(payload: PurchaseAttemptedPayload) {
        super({ name: PurchaseAttemptedEvent.EVENT_NAME, payload });
    }
}
