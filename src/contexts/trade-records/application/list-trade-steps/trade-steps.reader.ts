import type { AppliedSticker } from "@/contexts/shared-kernel/domain/item-details";

export type TradeStepName =
    | "bought"
    | "received"
    | "listed"
    | "sold"
    | "delivered"
    | "held"
    | "credited"
    | "listing_cancelled"
    | "cancelled"
    | "disputed"
    | "reversed";

export type TradeStep = {
    key: string;
    step: TradeStepName;
    at: number;
    accountId: number;
    marketHashName: string;
    purchaseId: number | null;
    depositId: number | null;
    priceCents: number | null;
    profitCents: number | null;
    until: number | null;
    wearFloat: number | null;
    fadePercentage: number | null;
    bluePercentage: number | null;
    stickers: AppliedSticker[] | null;
};

export interface TradeStepsReader {
    listLatest(accountId: number, limit: number): Promise<TradeStep[]>;
}
