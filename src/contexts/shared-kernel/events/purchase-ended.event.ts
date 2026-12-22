import { IntegrationEvent } from "@/packages/building-blocks/integration-event";
import type { PurchaseOutcome } from "./purchase-outcome";

export type PurchaseEndedPayload = {
    accountId: number;
    purchaseId: number;
    depositId: number;
    marketHashName: string;
    valueCents: number;
    recommendedCents: number | null;
    wearFloat: number | null;
    outcome: PurchaseOutcome;
    boughtAt: number | null;
    endedAt: number | null;
};

export class PurchaseEndedEvent extends IntegrationEvent<PurchaseEndedPayload> {
    static readonly EVENT_NAME = "purchase_ended";

    constructor(payload: PurchaseEndedPayload) {
        super({ name: PurchaseEndedEvent.EVENT_NAME, payload });
    }
}
