export type PurchaseInvoice = {
    invoiceId: number;
    depositId: number;
    aboveRecommendedBps: number | null;
    boughtAt: number;
};

export type PurchaseReversal = {
    invoiceId: number;
    depositId: number;
    reversedAt: number;
};

export type HistoricalPurchase = {
    purchaseId: number;
    depositId: number;
    marketHashName: string;
    wearFloat: number | null;
    purchaseCents: number;
    recommendedCents: number | null;
    receivedAt: number | null;
};

export type HistoricalCredit = {
    assetId: string;
    marketHashName: string;
    creditedCents: number;
    creditedAt: number;
};

export type TradeHistory = {
    purchases: PurchaseInvoice[];
    reversals: PurchaseReversal[];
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

export interface TradeHistoryGateway
    extends TradeHistoryGateway.ReadSince, TradeHistoryGateway.FindPurchase, TradeHistoryGateway.FindSale {}

export namespace TradeHistoryGateway {
    export interface ReadSince {
        readSince(since: number): Promise<TradeHistory>;
    }

    export interface FindPurchase {
        findPurchase(depositId: number): Promise<HistoricalPurchase | undefined>;
    }

    export interface FindSale {
        findSale(depositId: number): Promise<HistoricalSale | undefined>;
    }
}
