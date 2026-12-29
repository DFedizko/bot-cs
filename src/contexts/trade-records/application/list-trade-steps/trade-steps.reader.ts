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
};

export interface TradeStepsReader {
    listLatest(accountId: number, limit: number): Promise<TradeStep[]>;
}
