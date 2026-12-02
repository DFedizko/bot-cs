export namespace GetInventory {
    export interface Response {
        success: true;
        updatedAt: number;
        allowUpdate: boolean;
        data: InventoryItem[];
    }
    export type ErrorResponse = Record<string, never>;
}

export interface InventoryItem {
    asset_id: number;
    created_at: string;
    custom_price_percentage?: number | null;
    full_position: number;
    icon_url: string;
    id: number;
    invalid?: string;
    is_commodity: boolean;
    market_name: string;
    market_value: number;
    name_color: string;
    position: number | null;
    preview_id: string | null;
    price_is_unreliable: number;
    stickers: InventoryItemSticker[];
    tradable: boolean;
    tradelock: boolean;
    updated_at: string;
    wear: number;
}

interface InventoryItemSticker {
    sticker_id: number;
    wear: number | null;
    name: string;
    image: string;
}
