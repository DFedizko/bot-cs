import type {
    TradeStatus,
    TradeStatusMessage,
} from "@/contexts/trading/shared/infrastructure/csgoempire/types/trade-status";
import type {
    DepositTradeStatusData,
    DepositTradeStatusEvent,
    DepositTradeStatusUpdate,
    WithdrawalTradeStatusUpdate,
} from "@/contexts/trading/deposit/infrastructure/ws/csgoempire/deposit-trade-status";
import {
    BUYER_TRADE_URL,
    DEPOSIT_ASSET_ID,
    DEPOSIT_EXPIRES_AT,
    DEPOSIT_ID,
    DEPOSIT_ITEM_ID,
    DEPOSIT_MARKET_NAME,
    DEPOSIT_TRADE_OFFER_ID,
    DEPOSIT_VALUE,
} from "../../../http/csgoempire/__mocks__/active-trades.mock";

const SENT_AT = DEPOSIT_EXPIRES_AT - 43_000;
export const PROTECTION_END_AT = SENT_AT + 604_216;
export const LISTED_RECOMMENDED_CENTS = 69;
const WITHDRAWAL_ID = 221232898;

const depositData = (overrides: Partial<DepositTradeStatusData> = {}): DepositTradeStatusData => ({
    created_at: "2025-02-24 10:00:00",
    updated_at: "2025-02-24 10:05:00",
    id: DEPOSIT_ID,
    item_id: DEPOSIT_ITEM_ID,
    item: { market_name: DEPOSIT_MARKET_NAME, market_value: 4.99, asset_id: DEPOSIT_ASSET_ID },
    total_value: DEPOSIT_VALUE,
    suggested_price: LISTED_RECOMMENDED_CENTS,
    ...overrides,
});

export const depositUpdate = (overrides: Partial<DepositTradeStatusData> = {}): DepositTradeStatusUpdate => ({
    type: "deposit",
    data: depositData(overrides),
});

export const listedUpdate = () =>
    depositUpdate({ status: 2, metadata: { auction_number_of_bids: 0, item_inspected: false } });

export const confirmingUpdate = () =>
    depositUpdate({ status: 4, status_message: "Confirming", tradeoffer_id: DEPOSIT_TRADE_OFFER_ID });

export const sendingUpdate = () =>
    depositUpdate({
        status: 3,
        status_message: "Sending",
        tradeoffer_id: DEPOSIT_TRADE_OFFER_ID,
        metadata: {
            trade_url: BUYER_TRADE_URL,
            expires_at: DEPOSIT_EXPIRES_AT,
            item_validation: { numWrongItemDetections: 0, validItemDetected: false },
        },
    });

export const sellerClickedSendUpdate = () =>
    depositUpdate({ tradeoffer_id: DEPOSIT_TRADE_OFFER_ID, metadata: { seller_clicked_send_at: SENT_AT } });

export const sentUpdate = () =>
    depositUpdate({
        status: 5,
        status_message: "Sent",
        tradeoffer_id: DEPOSIT_TRADE_OFFER_ID,
        item: { market_name: DEPOSIT_MARKET_NAME, market_value: 4.99, wear: 0.37, asset_id: DEPOSIT_ASSET_ID },
        metadata: { item_validation: { validItemDetected: true, validatedAt: SENT_AT }, expires_at: SENT_AT + 43_200 },
    });

export const acceptedUpdate = () =>
    depositUpdate({
        status: 13,
        status_message: "Completed But Reversible",
        tradeoffer_id: DEPOSIT_TRADE_OFFER_ID,
        metadata: {
            verified_as_accepted_by_automation: true,
            completed_but_reversible_at: SENT_AT,
            trade_protection_end_at: PROTECTION_END_AT,
            partial_payment: {
                amount_coins: 1,
                paid_at: null,
                blocked_at: "2025-02-24 10:10:00",
                unblocked_at: null,
                unblocked_amount_coins: null,
                refunded_at: null,
                error: null,
                payments: [{ type: "daily_rewards", amount_coins: 1 }],
            },
        },
    });

export const statusUpdateFromDocs = (status: TradeStatus, statusMessage: TradeStatusMessage) =>
    depositUpdate({ status, status_message: statusMessage });

export const withdrawalUpdate = (): WithdrawalTradeStatusUpdate => ({
    type: "withdrawal",
    data: { id: WITHDRAWAL_ID },
});

export const tradeStatusEvent = (...updates: DepositTradeStatusEvent) => updates satisfies DepositTradeStatusEvent;
