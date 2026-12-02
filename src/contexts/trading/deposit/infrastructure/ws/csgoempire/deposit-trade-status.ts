import type {
    TradeStatus,
    TradeStatusMessage,
} from "@/contexts/trading/shared/infrastructure/csgoempire/types/trade-status";
import type { TradePartner } from "../../http/csgoempire/types/trade-partner";

export interface DepositTradeStatusItem {
    market_name: string;
    market_value: number;
    asset_id: number;
    wear?: number;
}

export interface DepositItemValidation {
    validItemDetected: boolean;
    validatedAt?: number;
    numWrongItemDetections?: number;
}

export interface DepositPartialPayment {
    amount_coins: number;
    paid_at: string | null;
    blocked_at: string | null;
    unblocked_at: string | null;
    unblocked_amount_coins: number | null;
    refunded_at: string | null;
    error: string | null;
    payments: { type: string; amount_coins: number }[];
}

export interface DepositTradeStatusMetadata {
    auction_number_of_bids?: number;
    item_inspected?: boolean;
    expires_at?: number;
    item_validation?: DepositItemValidation;
    partner?: TradePartner;
    trade_url?: string;
    seller_clicked_send_at?: number;
    verified_as_accepted_by_automation?: boolean;
    completed_but_reversible_at?: number;
    trade_protection_end_at?: number;
    partial_payment?: DepositPartialPayment;
}

export interface DepositTradeStatusData {
    id: number;
    item_id: number;
    status?: TradeStatus;
    status_message?: TradeStatusMessage;
    tradeoffer_id?: number;
    total_value: number;
    suggested_price: number;
    created_at: string;
    updated_at: string;
    item: DepositTradeStatusItem;
    metadata?: DepositTradeStatusMetadata;
}

export interface DepositTradeStatusUpdate {
    type: "deposit";
    data: DepositTradeStatusData;
}

export interface WithdrawalTradeStatusUpdate {
    type: "withdrawal";
    data: { id: number };
}

export type DepositTradeStatusEvent = (DepositTradeStatusUpdate | WithdrawalTradeStatusUpdate)[];
