import { IntegrationEvent } from "@/packages/building-blocks/integration-event";
import type { PurchaseAttemptKind } from "./purchase-attempt-kind";

export type PurchaseAttemptedPayload = {
    accountId: number;
    depositId: number;
    kind: PurchaseAttemptKind;
    valueCents: number;
};

export class PurchaseAttemptedEvent extends IntegrationEvent<PurchaseAttemptedPayload> {
    static readonly EVENT_NAME = "purchase_attempted";

    constructor(payload: PurchaseAttemptedPayload) {
        super({ name: PurchaseAttemptedEvent.EVENT_NAME, payload });
    }
}
