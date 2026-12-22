export type HistoricalPurchase = {
    purchaseId: number;
    depositId: number;
    marketHashName: string;
    wearFloat: number | null;
    purchaseCents: number;
    recommendedCents: number | null;
    aboveRecommendedBps: number | null;
    boughtAt: number;
    receivedAt: number | null;
};

export type HistoricalCredit = {
    assetId: string;
    marketHashName: string;
    creditedCents: number;
    creditedAt: number;
};

export type TradeHistory = {
    purchases: HistoricalPurchase[];
    credits: HistoricalCredit[];
    syncedUntil: number;
};

export type HistoricalSale = {
    depositId: number;
    saleCents: number;
    soldAt: number | null;
    reversibleAt: number | null;
    reversalWindowEndsAt: number | null;
};

export interface TradeHistoryGateway extends TradeHistoryGateway.ReadSince, TradeHistoryGateway.FindSale {}

export namespace TradeHistoryGateway {
    export interface ReadSince {
        readSince(since: number): Promise<TradeHistory>;
    }

    export interface FindSale {
        findSale(depositId: number): Promise<HistoricalSale | undefined>;
    }
}
