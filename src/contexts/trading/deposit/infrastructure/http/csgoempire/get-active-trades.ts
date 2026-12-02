import type {
    TradeStatus,
    TradeStatusMessage,
} from "@/contexts/trading/shared/infrastructure/csgoempire/types/trade-status";
import type { ItemValidation } from "./types/item-validation";
import type { TradePartner } from "./types/trade-partner";

export namespace GetActiveTrades {
    export interface Response {
        success: true;
        data: { deposits: ActiveDeposit[]; withdrawals: ActiveTradesWithdrawal[] };
    }
    export type ErrorResponse = Record<string, never>;
    export type RateLimitResponse = "";
}

export interface ActiveDeposit {
    id: number;
    total_value: number;
    item_id: number;
    item: ActiveDepositItem;
    status: TradeStatus;
    status_message?: TradeStatusMessage;
    tradeoffer_id?: number;
    metadata: ActiveDepositMetadata;
    created_at: string;
    updated_at: string;
    suggested_price: number;
}

export interface ActiveDepositItem {
    app_id?: number;
    context_id?: number;
    type: string;
    asset_id: number;
    blue_percentage: number | null;
    created_at: string;
    fade_percentage: number | null;
    full_position: number;
    icon_url: string;
    id: number;
    is_commodity: boolean;
    market_name: string;
    market_value: number;
    name_color: string;
    position: number | null;
    preview_id: string;
    price_is_unreliable: boolean;
    stickers: never[];
    suggested_price: number;
    tradable: boolean;
    trade_exists: boolean;
    tradelock: boolean;
    updated_at: string;
    wear: number;
}

export interface ActiveDepositMetadata {
    item_validation?: ItemValidation;
    expires_at?: number;
    trade_url?: string;
    item_inspected?: boolean;
    partner?: TradePartner;
    auction_number_of_bids?: number;
}

export interface ActiveTradesWithdrawal {
    id: number;
    total_value: number;
    item_id: number;
    item: ActiveTradesWithdrawalItem;
    status: TradeStatus;
    status_message: TradeStatusMessage;
    tradeoffer_id: number;
    metadata: ActiveTradesWithdrawalMetadata;
    created_at: string;
    updated_at: string;
}

interface ActiveTradesWithdrawalItem {
    market_name: string;
    market_value: number;
    icon_url: string;
    id: number;
    is_commodity: boolean;
    name_color: string;
    price_is_unreliable: boolean;
    suggested_price: number;
    asset_id?: number;
    blue_percentage?: number | null;
    fade_percentage?: number | null;
    preview_id?: string;
    stickers?: never[];
    type?: string;
    wear?: number;
    marketplace_privacy_protection_level?: string;
}

interface ActiveTradesWithdrawalMetadata {
    item_validation: ItemValidation;
    expires_at: number;
    auction_number_of_bids: number;
    partner?: TradePartner;
}
