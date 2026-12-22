export type PurchaseInvoice = {
    invoiceId: number;
    depositId: number;
    aboveRecommendedBps: number | null;
    boughtAt: number;
};

export type PurchaseRefund = {
    invoiceId: number;
    depositId: number;
    reversed: boolean;
    refundedAt: number;
};

export type HistoricalPurchase = {
    purchaseId: number;
    depositId: number;
    marketHashName: string;
    wearFloat: number | null;
    purchaseCents: number;
    recommendedCents: number | null;
    boughtAt: number;
    receivedAt: number | null;
    cancelledAt: number | null;
};

export type HistoricalCredit = {
    assetId: string;
    marketHashName: string;
    creditedCents: number;
    creditedAt: number;
};

export type TradeHistory = {
    purchases: PurchaseInvoice[];
    refunds: PurchaseRefund[];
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
    extends
        TradeHistoryGateway.ReadSince,
        TradeHistoryGateway.FindPurchase,
        TradeHistoryGateway.FindPurchaseById,
        TradeHistoryGateway.FindSale {}

export namespace TradeHistoryGateway {
    export interface ReadSince {
        readSince(since: number): Promise<TradeHistory>;
    }

    export interface FindPurchase {
        findPurchase(depositId: number): Promise<HistoricalPurchase | undefined>;
    }

    export interface FindPurchaseById {
        findPurchaseById(purchaseId: number): Promise<HistoricalPurchase | undefined>;
    }

    export interface FindSale {
        findSale(depositId: number): Promise<HistoricalSale | undefined>;
    }
}
