import {
    InvoiceKind,
    type HistoricalInvoice,
    type UnknownInvoice,
} from "../../application/reconcile-trades/trade-history.gateway";
import type { Transaction, TransactionItem } from "../http/csgoempire/get-transactions";
import { CsgInvoiceStatuses, type InvoiceTransaction } from "./csg-invoice-statuses";

type InvoiceSubject = Pick<UnknownInvoice, "kind" | "depositId" | "assetId" | "marketHashName">;

export class CsgInvoices {
    static allIn(transactions: Transaction[]): HistoricalInvoice[] {
        return transactions
            .filter((transaction) => CsgInvoiceStatuses.isInvoice(transaction))
            .map((invoice) => ({
                ...CsgInvoices.subjectOf(invoice),
                invoiceId: invoice.data.id,
                datedAt: invoice.timestamp_raw,
            }));
    }

    static unknownIn(transactions: Transaction[]): UnknownInvoice[] {
        return transactions
            .filter((transaction) => CsgInvoiceStatuses.isInvoice(transaction))
            .filter((invoice) => !CsgInvoiceStatuses.isKnown(invoice))
            .map((invoice) => ({
                ...CsgInvoices.subjectOf(invoice),
                invoiceId: invoice.data.id,
                status: invoice.data.status,
                statusName: invoice.data.status_name,
            }));
    }

    private static subjectOf(invoice: InvoiceTransaction): InvoiceSubject {
        if (CsgInvoiceStatuses.isWithdrawal(invoice)) {
            const depositId = invoice.data.metadata.deposit_id ?? null;
            return { kind: InvoiceKind.WITHDRAWAL, depositId, assetId: null, marketHashName: null };
        }
        const item = invoice.data.metadata.item as TransactionItem | undefined;
        const assetId = item ? String(item.asset_id) : null;
        return { kind: InvoiceKind.DEPOSIT, depositId: null, assetId, marketHashName: item?.market_name ?? null };
    }
}
