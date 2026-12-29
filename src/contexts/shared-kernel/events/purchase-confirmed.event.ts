import { IntegrationEvent } from "@/packages/building-blocks/integration-event";
import type { ItemDetails } from "../domain/item-details";

export type PurchaseConfirmedPayload = {
    accountId: number;
    purchaseId: number;
    depositId: number;
    marketHashName: string;
    priceCents: number;
    recommendedPriceCents: number | null;
    wearFloat: number | null;
    itemDetails: ItemDetails;
    reportedAt: number | null;
};

export class PurchaseConfirmedEvent extends IntegrationEvent<PurchaseConfirmedPayload> {
    static readonly EVENT_NAME = "purchase_confirmed";

    constructor(payload: PurchaseConfirmedPayload) {
        super({ name: PurchaseConfirmedEvent.EVENT_NAME, payload });
    }
}
