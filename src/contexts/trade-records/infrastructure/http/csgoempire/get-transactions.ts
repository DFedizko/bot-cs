export namespace GetTransactions {
    export interface Request {
        page: number;
    }
    export interface Response {
        success: true;
        current_page: number;
        data: Transaction[];
        first_page_url: string;
        from: number | null;
        last_page: number;
        last_page_url: string;
        next_page_url: string | null;
        path: string;
        per_page: number;
        prev_page_url: string | null;
        to: number | null;
        total: number;
    }
    export type ErrorResponse = Record<string, never>;
    export type RateLimitResponse = "";
}

export type Transaction = DepositInvoiceTransaction | WithdrawalInvoiceTransaction | OtherTransaction;

export type InvoiceStatus = 200 | 201 | 205 | 300 | 301 | 403 | (number & {});

export interface TransactionBase {
    id: number;
    secure_id?: string;
    type: string;
    balance: number;
    balance_before_coins?: string;
    delta: number;
    delta_coins?: string;
    balance_after: number;
    balance_after_coins?: string;
    timestamp: number;
    timestamp_raw: number;
    date: string;
    invoice_id: number | null;
    user_id?: number;
    note?: string | null;
    currency?: number;
}

export interface Invoice<TMetadata> {
    id: number;
    processor_id?: number;
    processor_name: string;
    status: InvoiceStatus;
    status_name: string;
    metadata: TMetadata;
}

export interface DepositInvoiceTransaction extends TransactionBase {
    key: "deposit_invoices";
    data: Invoice<DepositInvoiceMetadata>;
}

export interface WithdrawalInvoiceTransaction extends TransactionBase {
    key: "withdrawal_invoices";
    data: Invoice<WithdrawalInvoiceMetadata>;
}

export interface OtherTransaction extends TransactionBase {
    key: "tip" | "failed_auction_fee" | (string & {});
    data: { id: number } | null;
}

export interface DepositInvoiceMetadata {
    item_id: number;
    expected_price: number;
    payment_method: string;
    item: TransactionItem;
    penalty: boolean;
    verified_as_accepted_by_automation?: boolean;
    can_be_bought_with_skin_balance?: boolean;
    partial_payment?: PartialPayment;
}

export interface PartialPayment {
    amount_coins: number;
    paid_at: string | null;
    blocked_at: string | null;
    unblocked_at: string | null;
    unblocked_amount_coins: number | null;
    refunded_at: string | null;
    error: string | null;
    payments: { type: string; amount_coins: number }[];
}

export interface WithdrawalInvoiceMetadata {
    deposit_id: number;
    id: number;
    payment_method: string;
    penalty: boolean;
    depositor_id?: number;
    buy_order_id?: number | null;
    reversed?: boolean;
    above_recommended_price?: number | null;
    auction_highest_bid?: number;
    auction_highest_bidder?: number;
    auction_number_of_bids?: number;
    auction_ends_at?: number;
    tradeoffer_id?: number;
}

export interface TransactionItem {
    app_id: number;
    context_id: number;
    type: string;
    asset_id: number;
    id: number;
    is_commodity: boolean;
    market_name: string;
    market_value: number;
    suggested_price: number;
    wear: number | null;
}
