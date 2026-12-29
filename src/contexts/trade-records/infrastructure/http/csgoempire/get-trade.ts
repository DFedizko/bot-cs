export namespace GetTrade {
    export interface Request {
        id: number;
        type: "deposit" | "withdrawal";
    }
    export interface Response {
        success: true;
        data: Trade;
    }
    export interface NotFoundResponse {
        success: true;
        data?: { bid: null; deposit: null; withdrawal: null };
    }
}

export interface Trade {
    id: number;
    total_value: number;
    item_id: number;
    item: TradeItem;
    status: number;
    status_message: string;
    tradeoffer_id: number;
    metadata: TradeMetadata;
    created_at: string;
    updated_at: string;
}

export interface TradeItem {
    asset_id: number;
    id: number;
    is_commodity: boolean;
    market_name: string;
    market_value: number;
    suggested_price: number;
    wear?: number | null;
    type?: string;
    fade_percentage?: string | number | null;
    blue_percentage?: string | number | null;
    stickers?: TradeItemSticker[];
    keychains?: TradeItemKeychain[];
}

export interface TradeItemSticker {
    name: string;
    slot?: number;
    stickerId?: number;
    sticker_id?: number;
    offsetX?: number;
    offsetY?: number;
    wear?: number | null;
    image?: string;
}

export interface TradeItemKeychain {
    name: string;
    slot?: number;
    keychainId?: number;
}

export interface TradeMetadata {
    expires_at?: number;
    seller_clicked_send_at?: number;
    completed_but_reversible_at?: number | null;
    trade_protection_end_at?: number | null;
    verified_as_accepted_by_automation?: boolean;
    item_inspected?: boolean;
    auction_highest_bid?: number;
    auction_highest_bidder?: number;
    auction_number_of_bids?: number;
    auction_ends_at?: number;
}
