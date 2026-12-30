import type { DepositEnding } from "@/contexts/shared-kernel/events/deposit-ending";
import type { ItemDetails } from "@/contexts/shared-kernel/domain/item-details";

export type PurchaseInvoice = {
    invoiceId: number;
    depositId: number;
    aboveReferenceBps: number | null;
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
    itemDetails: ItemDetails;
    purchaseCents: number;
    purchaseReferenceCents: number | null;
    boughtAt: number;
    receivedAt: number | null;
    cancelledAt: number | null;
};

export type HistoricalCredit = {
    assetId: string;
    marketHashName: string;
    creditedCents: number;
    datedAt: number;
};

export const InvoiceKind = { DEPOSIT: "deposit", WITHDRAWAL: "withdrawal" } as const;

export type UnknownInvoice = {
    kind: (typeof InvoiceKind)[keyof typeof InvoiceKind];
    invoiceId: number;
    depositId: number | null;
    assetId: string | null;
    marketHashName: string | null;
    status: number;
    statusName: string;
};

export type HistoricalInvoice = Pick<
    UnknownInvoice,
    "kind" | "invoiceId" | "depositId" | "assetId" | "marketHashName"
> & { datedAt: number };

export type TradeHistory = {
    purchases: PurchaseInvoice[];
    refunds: PurchaseRefund[];
    credits: HistoricalCredit[];
    invoices: HistoricalInvoice[];
    unknownInvoices: UnknownInvoice[];
    syncedUntil: number;
};

export type SaleEnding = { as: DepositEnding; at: number };

export type HistoricalSale = {
    depositId: number;
    saleCents: number;
    soldAt: number | null;
    reversibleAt: number | null;
    reversalWindowEndsAt: number | null;
    completedAt: number | null;
    paid: boolean;
    unaccepted: boolean;
    ending: SaleEnding | null;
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
