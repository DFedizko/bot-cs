import type { Trade } from "@/contexts/trade-records/infrastructure/http/csgoempire/get-trade";
import type { WithdrawalInvoiceTransaction } from "@/contexts/trade-records/infrastructure/http/csgoempire/get-transactions";
import { mp7Withdrawal } from "./trades.mock";
import { MP7_NAME, purchaseTransaction } from "./transactions.mock";

export const WON_DEPOSIT_ID = 900000007;
export const WON_INVOICE_ID = 900000023;
export const WON_PURCHASE_ID = 90000005;
export const WON_CENTS = 499;
export const WON_AT = Date.parse("2026-11-05T09:00:00Z");
export const WON_ABOVE_RECOMMENDED_BPS = -718;
export const HANDED_OVER_AT = Date.parse("2026-11-05T09:20:00Z");
export const PROTECTION_ENDS_AT = Date.parse("2026-11-13T00:00:00Z");
const WON_PERCENT = -7.18;
const SECONDS = 1000;
const FIRST_BID = { invoiceId: 900000021, cents: 478, percent: -11.1, at: WON_AT - 20 * SECONDS };
const SECOND_BID = { invoiceId: 900000022, cents: 488, percent: -9.14, at: WON_AT - 10 * SECONDS };
const REVERSED_BID = { invoiceId: 900000029, cents: 515, percent: 0.8, at: WON_AT };
const WINNING_BID = { invoiceId: WON_INVOICE_ID, cents: WON_CENTS, percent: WON_PERCENT, at: WON_AT };
export const DISPUTE_REFUNDED_AT = Date.parse("2026-11-05T10:30:00Z");
export const WITHDRAWAL_CANCELLED_AT = Date.parse("2026-11-05T09:15:00Z");
export const REVERSED_AT = WON_AT + 60 * SECONDS;
const AWAITING_REVERSAL_WINDOW = { status: 205, status_name: "Awaiting Reversal Window" } as const;
const DECLINED = { status: 301, status_name: "Declined" } as const;
const REVERSAL_DONE = { status: 403, status_name: "Reversal Done (Cancelable)" } as const;

type InvoiceState = { status: number; status_name: string };
type AuctionBid = { invoiceId: number; cents: number; percent: number; at: number };

const auctionBid = (bid: AuctionBid, state: InvoiceState): WithdrawalInvoiceTransaction => {
    const withdrawal = purchaseTransaction({ itemId: WON_DEPOSIT_ID, at: bid.at, cents: bid.cents });
    const auctionEnd = { auction_ends_at: WON_AT / SECONDS };
    const metadata = { ...withdrawal.data.metadata, ...auctionEnd, above_recommended_price: bid.percent };
    return {
        ...withdrawal,
        type: `P2P Auction Bid  - ${MP7_NAME}`,
        data: { ...withdrawal.data, ...state, id: bid.invoiceId, metadata },
    };
};

const refunded = (debit: WithdrawalInvoiceTransaction, at: number): WithdrawalInvoiceTransaction => ({
    ...debit,
    delta: -debit.delta,
    timestamp: at / SECONDS,
    timestamp_raw: at,
});

const debitAndCredit = (bid: AuctionBid, state: InvoiceState, creditedAt: number): WithdrawalInvoiceTransaction[] => {
    const debit = auctionBid(bid, state);
    return [debit, refunded(debit, creditedAt)];
};

export const auctionWin = (): WithdrawalInvoiceTransaction => auctionBid(WINNING_BID, AWAITING_REVERSAL_WINDOW);

export const refundedWin = (): WithdrawalInvoiceTransaction[] =>
    debitAndCredit(WINNING_BID, DECLINED, DISPUTE_REFUNDED_AT);

export const declinedBids = (): WithdrawalInvoiceTransaction[] => [
    ...debitAndCredit(FIRST_BID, DECLINED, SECOND_BID.at),
    ...debitAndCredit(SECOND_BID, DECLINED, WON_AT),
];

export const declinedAfterWinning = (): WithdrawalInvoiceTransaction[] =>
    debitAndCredit(REVERSED_BID, DECLINED, REVERSED_AT);

export const fixedPriceDeclined = (): WithdrawalInvoiceTransaction[] =>
    declinedAfterWinning().map((payment) => {
        const { deposit_id, id, payment_method, penalty } = payment.data.metadata;
        const metadata = { deposit_id, id, payment_method, penalty };
        return { ...payment, type: `P2P Withdrawal - ${MP7_NAME}`, data: { ...payment.data, metadata } };
    });

export const reversedPurchase = (): WithdrawalInvoiceTransaction[] =>
    debitAndCredit(REVERSED_BID, REVERSAL_DONE, REVERSED_AT);

export const fixedPricePurchase = (): WithdrawalInvoiceTransaction => {
    const purchase = auctionWin();
    const { deposit_id, id, payment_method, penalty } = purchase.data.metadata;
    const metadata = { deposit_id, id, payment_method, penalty };
    return { ...purchase, type: `P2P Withdrawal - ${MP7_NAME}`, data: { ...purchase.data, metadata } };
};

export const wonWithdrawal = (overrides: Partial<Trade> = {}): Trade =>
    mp7Withdrawal({
        id: WON_PURCHASE_ID,
        item_id: WON_DEPOSIT_ID,
        total_value: WON_CENTS,
        status: 13,
        status_message: "Completed But Reversible",
        metadata: {
            completed_but_reversible_at: HANDED_OVER_AT / SECONDS,
            trade_protection_end_at: PROTECTION_ENDS_AT / SECONDS,
        },
        created_at: "2026-11-05 09:00:00",
        updated_at: "2026-11-05 09:20:30",
        ...overrides,
    });

export const sentWithdrawal = (): Trade => wonWithdrawal({ status: 5, status_message: "Sent", metadata: {} });

export const cancelledWithdrawal = (): Trade =>
    wonWithdrawal({ status: 8, status_message: "Canceled", metadata: {}, updated_at: "2026-11-05 09:15:00" });

const verifiedAs = (accepted: boolean, overrides: Partial<Trade> = {}): Trade => {
    const { metadata } = wonWithdrawal();
    return wonWithdrawal({ metadata: { ...metadata, verified_as_accepted_by_automation: accepted }, ...overrides });
};

export const acceptedWithdrawal = (): Trade => verifiedAs(true);

export const neverSentWithdrawal = (): Trade =>
    verifiedAs(false, { status_message: "The receiver was penalized on success trade." });

export const disputedWithdrawal = (): Trade =>
    verifiedAs(false, { status: 8, status_message: "Canceled", updated_at: "2026-11-05 10:30:00" });

export const neverSentSettled = (): Trade =>
    verifiedAs(false, { status: 6, status_message: "Completed", updated_at: "2026-11-13 00:00:30" });

export const settledWithdrawal = (): Trade =>
    wonWithdrawal({ status: 6, status_message: "Completed", updated_at: "2026-11-13 00:00:30" });

export const wonWithoutHandover = (handedOver: { completed_but_reversible_at?: null }): Trade =>
    wonWithdrawal({ metadata: handedOver });

export const settledWin = (): WithdrawalInvoiceTransaction => {
    const win = auctionWin();
    return { ...win, data: { ...win.data, status: 300, status_name: "Complete" } };
};
