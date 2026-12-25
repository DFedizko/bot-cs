import type {
    DepositInvoiceTransaction,
    GetTransactions,
    OtherTransaction,
    Transaction,
    WithdrawalInvoiceTransaction,
} from "@/contexts/trade-records/infrastructure/http/csgoempire/get-transactions";

export const ACCOUNT_ID = 9000001;
export const MP7_NAME = "StatTrak™ MP7 | Armor Core (Field-Tested)";
export const MP7_ITEM_ID_WHEN_BOUGHT = 900000002;
export const MP7_BOUGHT_AT = 1745975028303;
export const MP7_PURCHASE_CENTS = 44;
export const MP7_PURCHASE_INVOICE_ID = 900000011;
export const MP7_ASSET_ID = 90000000101;
export const MP7_EXPECTED_PRICE = 326;
export const MP7_PARTIALLY_PAID_AT = 1796222784000;
export const MP7_CREDITED_AT = 1796828801069;
export const MP7_CREDIT_INVOICE_ID = 900000012;
const COMPLETE = { status: 300, status_name: "Complete" } as const;
const DECLINED = { status: 301, status_name: "Declined" } as const;
const AWAITING_REVERSAL_WINDOW = { status: 205, status_name: "Awaiting Reversal Window" } as const;
const CREATED = { status: 200, status_name: "Created" } as const;
const PROCESSING = { status: 201, status_name: "Processing" } as const;
const PER_PAGE = 20;
const BASE_URL = "user/transactions";
const OUTBID_ITEM_ID = 900000004;
const OUTBID_BID_AT = 1796231033310;
const PENDING_ITEM_ID = 900000016;
const TIPPED_AT = 1783895456468;

const SECONDS = 1000;
const dateOf = (timestamp: number): string => new Date(timestamp).toISOString().slice(0, 19).replace("T", " ");
const moneyOf = (timestamp: number, delta: number) => ({
    balance: 50000,
    delta,
    balance_after: 50000 + delta,
    timestamp: timestamp / SECONDS,
    timestamp_raw: timestamp,
    date: dateOf(timestamp),
    invoice_id: null,
    user_id: ACCOUNT_ID,
    note: null,
    currency: 1,
});

export const purchaseTransaction = (
    overrides: { itemId?: number; at?: number; cents?: number; name?: string } = {},
): WithdrawalInvoiceTransaction => ({
    id: 9000000011,
    key: "withdrawal_invoices",
    type: `P2P Withdrawal - ${overrides.name ?? MP7_NAME}`,
    ...moneyOf(overrides.at ?? MP7_BOUGHT_AT, -(overrides.cents ?? MP7_PURCHASE_CENTS)),
    data: {
        id: MP7_PURCHASE_INVOICE_ID,
        processor_id: 3,
        processor_name: "Steam",
        ...COMPLETE,
        metadata: {
            deposit_id: overrides.itemId ?? MP7_ITEM_ID_WHEN_BOUGHT,
            id: overrides.itemId ?? MP7_ITEM_ID_WHEN_BOUGHT,
            payment_method: "auction_bid",
            depositor_id: 900001,
            penalty: false,
            above_recommended_price: -3.73,
            auction_highest_bid: overrides.cents ?? MP7_PURCHASE_CENTS,
            auction_highest_bidder: ACCOUNT_ID,
            auction_number_of_bids: 1,
            auction_ends_at: 1745975088,
        },
    },
});

export const purchaseReporting = (percent: number | null | undefined): WithdrawalInvoiceTransaction => {
    const purchase = purchaseTransaction();
    const metadata = { ...purchase.data.metadata, above_recommended_price: percent };
    return { ...purchase, data: { ...purchase.data, metadata } };
};

export const pendingPurchaseTransaction = (at: number): WithdrawalInvoiceTransaction => {
    const pending = purchaseTransaction({ itemId: PENDING_ITEM_ID, at });
    return { ...pending, data: { ...pending.data, ...CREATED } };
};

export const processingPurchase = (at: number): WithdrawalInvoiceTransaction => {
    const pending = pendingPurchaseTransaction(at);
    return { ...pending, data: { ...pending.data, ...PROCESSING } };
};

export const outbidTransaction = (): WithdrawalInvoiceTransaction => {
    const bid = purchaseTransaction({ itemId: OUTBID_ITEM_ID, at: OUTBID_BID_AT });
    return {
        ...bid,
        type: "P2P Auction Bid  - AK-47 | Point Disarray (Field-Tested)",
        data: { ...bid.data, ...DECLINED },
    };
};

export const creditTransaction = (
    overrides: { at?: number; delta?: number; assetId?: number; stillBlocked?: boolean } = {},
): DepositInvoiceTransaction => ({
    id: 9000000012,
    key: "deposit_invoices",
    type: `P2P Deposit - ${MP7_NAME}`,
    ...moneyOf(overrides.at ?? MP7_CREDITED_AT, overrides.delta ?? MP7_EXPECTED_PRICE - 1),
    data: {
        id: MP7_CREDIT_INVOICE_ID,
        processor_id: 3,
        processor_name: "Steam",
        ...COMPLETE,
        metadata: {
            item_id: 9000000001,
            expected_price: MP7_EXPECTED_PRICE,
            payment_method: "p2p",
            item: {
                app_id: 730,
                context_id: 2,
                type: "StatTrak™ Mil-Spec Grade SMG",
                asset_id: overrides.assetId ?? MP7_ASSET_ID,
                id: 9000000001,
                is_commodity: false,
                market_name: MP7_NAME,
                market_value: 3.26,
                suggested_price: 0.69,
                wear: 0.37,
            },
            penalty: false,
            verified_as_accepted_by_automation: true,
            can_be_bought_with_skin_balance: false,
            partial_payment: {
                amount_coins: 1,
                paid_at: "2026-12-02 14:46:24",
                blocked_at: "2026-12-02 14:46:24",
                unblocked_at: overrides.stillBlocked ? null : "2026-12-09 15:06:41",
                unblocked_amount_coins: overrides.stillBlocked ? null : 1,
                refunded_at: null,
                error: null,
                payments: [{ type: "daily_rewards", amount_coins: 1 }],
            },
        },
    },
});

export const saleInvoice = (
    state: { status: number; status_name: string },
    at: number,
    invoiceId = MP7_CREDIT_INVOICE_ID,
): DepositInvoiceTransaction => {
    const paid = creditTransaction({ at, delta: MP7_EXPECTED_PRICE });
    const metadata = { ...paid.data.metadata, partial_payment: undefined };
    return { ...paid, data: { ...paid.data, ...state, id: invoiceId, metadata } };
};

export const pendingSaleInvoice = (at: number): DepositInvoiceTransaction => saleInvoice(AWAITING_REVERSAL_WINDOW, at);

export const completeSaleInvoice = (at: number): DepositInvoiceTransaction => saleInvoice(COMPLETE, at);

export const partialCreditTransaction = (): DepositInvoiceTransaction =>
    creditTransaction({ at: MP7_PARTIALLY_PAID_AT, delta: 1 });

export const tipTransaction = (secondsEarlier = 0): OtherTransaction => ({
    id: 9000000013,
    key: "tip",
    type: "Tip",
    ...moneyOf(TIPPED_AT - secondsEarlier * SECONDS, -1628),
    data: { id: 9000002 },
});

export const transactionsPage = (all: Transaction[], page: number): GetTransactions.Response => {
    const lastPage = Math.max(1, Math.ceil(all.length / PER_PAGE));
    const data = all.slice((page - 1) * PER_PAGE, page * PER_PAGE);
    const urlOf = (number: number) => `${BASE_URL}?page=${number}`;
    return {
        success: true,
        current_page: page,
        data,
        first_page_url: urlOf(1),
        from: data.length === 0 ? null : (page - 1) * PER_PAGE + 1,
        last_page: lastPage,
        last_page_url: urlOf(lastPage),
        next_page_url: page < lastPage ? urlOf(page + 1) : null,
        path: BASE_URL,
        per_page: PER_PAGE,
        prev_page_url: page > 1 ? urlOf(page - 1) : null,
        to: data.length === 0 ? null : (page - 1) * PER_PAGE + data.length,
        total: all.length,
    };
};
