import { IntegrationEvent } from "@/packages/building-blocks/integration-event";
import type { ItemDetails, SellerRecord } from "./item-details";

export type ItemVerdict = "approved" | "rejected" | "skipped";

export type ItemJudgedPayload = {
    accountId: number;
    itemId: number;
    at: number;
    verdict: ItemVerdict;
    itemName: string;
    priceCents: number;
    recommendedPriceCents: number | null;
    maxCents: number;
    rule: { type: "percentage" | "value"; value: string | number };
    isAuction: boolean;
    endsAt: number | null;
    details: ItemDetails | null;
    seller: SellerRecord | null;
};

export class ItemJudgedEvent extends IntegrationEvent<ItemJudgedPayload> {
    static readonly EVENT_NAME = "item_judged";

    constructor(payload: ItemJudgedPayload) {
        super({ name: ItemJudgedEvent.EVENT_NAME, payload });
    }
}
