import type {
    DepositInvoiceTransaction,
    InvoiceStatus,
    Transaction,
    WithdrawalInvoiceTransaction,
} from "../http/csgoempire/get-transactions";

export type InvoiceTransaction = DepositInvoiceTransaction | WithdrawalInvoiceTransaction;

export class CsgInvoiceStatuses {
    private static readonly CREATED = 200;
    private static readonly PROCESSING = 201;
    private static readonly AWAITING_REVERSAL_WINDOW = 205;
    static readonly COMPLETE = 300;
    static readonly DECLINED = 301;
    static readonly REVERSAL_DONE = 403;
    private static readonly BOUGHT: InvoiceStatus[] = [
        CsgInvoiceStatuses.AWAITING_REVERSAL_WINDOW,
        CsgInvoiceStatuses.COMPLETE,
    ];
    private static readonly PENDING: InvoiceStatus[] = [
        CsgInvoiceStatuses.CREATED,
        CsgInvoiceStatuses.PROCESSING,
        CsgInvoiceStatuses.AWAITING_REVERSAL_WINDOW,
    ];
    private static readonly FINAL: InvoiceStatus[] = [
        CsgInvoiceStatuses.COMPLETE,
        CsgInvoiceStatuses.DECLINED,
        CsgInvoiceStatuses.REVERSAL_DONE,
    ];
    private static readonly DEPOSIT_INVOICES = "deposit_invoices";
    private static readonly WITHDRAWAL_INVOICES = "withdrawal_invoices";

    static isInvoice(transaction: Transaction): transaction is InvoiceTransaction {
        return CsgInvoiceStatuses.isDeposit(transaction) || CsgInvoiceStatuses.isWithdrawal(transaction);
    }

    static isDeposit(transaction: Transaction): transaction is DepositInvoiceTransaction {
        return transaction.key === CsgInvoiceStatuses.DEPOSIT_INVOICES;
    }

    static isWithdrawal(transaction: Transaction): transaction is WithdrawalInvoiceTransaction {
        return transaction.key === CsgInvoiceStatuses.WITHDRAWAL_INVOICES;
    }

    static isBought({ data }: WithdrawalInvoiceTransaction): boolean {
        return CsgInvoiceStatuses.BOUGHT.includes(data.status);
    }

    static isCredited(deposit: DepositInvoiceTransaction): boolean {
        return (
            CsgInvoiceStatuses.isItemSale(deposit) &&
            deposit.data.status === CsgInvoiceStatuses.COMPLETE &&
            !CsgInvoiceStatuses.isBlocked(deposit) &&
            !CsgInvoiceStatuses.isRefunded(deposit)
        );
    }

    static isPending(transaction: Transaction): boolean {
        if (CsgInvoiceStatuses.isWithdrawal(transaction)) return !CsgInvoiceStatuses.isFinal(transaction);
        return CsgInvoiceStatuses.isItemSale(transaction) && CsgInvoiceStatuses.isUnpaid(transaction);
    }

    static isKnown({ data }: InvoiceTransaction): boolean {
        return [...CsgInvoiceStatuses.PENDING, ...CsgInvoiceStatuses.FINAL].includes(data.status);
    }

    private static isBlocked({ data }: DepositInvoiceTransaction): boolean {
        const payment = data.metadata.partial_payment;
        return payment?.blocked_at != null && payment.unblocked_at == null;
    }

    private static isRefunded({ data }: DepositInvoiceTransaction): boolean {
        return data.metadata.partial_payment?.refunded_at != null;
    }

    private static isFinal({ data }: InvoiceTransaction): boolean {
        return CsgInvoiceStatuses.FINAL.includes(data.status);
    }

    private static isItemSale(transaction: Transaction): transaction is DepositInvoiceTransaction {
        return CsgInvoiceStatuses.isDeposit(transaction) && "item" in transaction.data.metadata;
    }

    private static isUnpaid(sale: DepositInvoiceTransaction): boolean {
        if (sale.data.status === CsgInvoiceStatuses.COMPLETE)
            return CsgInvoiceStatuses.isBlocked(sale) && !CsgInvoiceStatuses.isRefunded(sale);
        return !CsgInvoiceStatuses.isFinal(sale);
    }
}
