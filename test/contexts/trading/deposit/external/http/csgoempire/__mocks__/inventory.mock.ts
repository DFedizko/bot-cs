import type {
    GetInventory,
    InventoryItem,
} from "@/contexts/trading/deposit/infrastructure/http/csgoempire/get-inventory";

export const DEPOSITABLE_ITEM_ID = 50696;
export const DEPOSITABLE_ASSET_ID = 27299195480;
export const DEPOSITABLE_MARKET_NAME = "StatTrak™ MAG-7 | Justice (Factory New)";
export const DEPOSITABLE_MARKET_VALUE = 3267;
export const IN_DEPOSIT_ITEM_ID = 50755;
export const IN_DEPOSIT_REASON = "This item is currently in an active deposit.";

export const inDepositItem = (): InventoryItem => ({
    asset_id: 26876810352,
    created_at: "2022-10-14 13:54:35",
    custom_price_percentage: null,
    full_position: 83,
    icon_url:
        "-9a81dlWLwJ2UUGcVs_nsVtzdOEdtWwKGZZLQHTxDZ7I56KU0Zwwo4NUX4oFJZEHLbXH5ApeO4YmlhxYQknCRvCo04DEVlxkKgpovbSsLQJf1ObcTjxP09i5hJCHkuXLI7PQhW4",
    id: IN_DEPOSIT_ITEM_ID,
    invalid: IN_DEPOSIT_REASON,
    is_commodity: false,
    market_name: "★ M9 Bayonet | Forest DDPAT (Factory New)",
    market_value: 48882,
    name_color: "8650AC",
    position: null,
    preview_id: "43246cdca7fe",
    price_is_unreliable: 1,
    stickers: [],
    tradable: true,
    tradelock: false,
    updated_at: "2022-10-18 08:46:45",
    wear: 0.064,
});

export const depositableItem = (overrides: Partial<InventoryItem> = {}): InventoryItem => ({
    asset_id: DEPOSITABLE_ASSET_ID,
    created_at: "2022-10-14 13:54:34",
    full_position: 27,
    icon_url:
        "-9a81dlWLwJ2UUGcVs_nsVtzdOEdtWwKGZZLQHTxDZ7I56KU0Zwwo4NUX4oFJZEHLbXH5ApeO4YmlhxYQknCRvCo04DEVlxkKgpou7umeldf0Ob3fDxBvYyJgIWIn_n9MLrdn39I18l4jeHVu9n00Ve2-xA6Nmn6IoXEdwI8ZliD_lG8wOy-0JPu7ZvBzHUysyIq7HqLlhPm0hEYb-c-0aCYkDuS",
    id: DEPOSITABLE_ITEM_ID,
    is_commodity: false,
    market_name: DEPOSITABLE_MARKET_NAME,
    market_value: DEPOSITABLE_MARKET_VALUE,
    name_color: "CF6A32",
    position: 2,
    preview_id: null,
    price_is_unreliable: 0,
    stickers: [
        {
            sticker_id: 3453,
            wear: null,
            name: "Legendary Eagle Master (Holo)",
            image: "-9a81dlWLwJ2UUGcVs_nsVtzdOEdtWwKGZZLQHTxDZ7I56KU0Zwwo4NUX4oFJZEHLbXQ9QVcJY8gulReQ0DFSua4xJ2DAgs7KhNStbKoJhJk2KrJIjsQ5Y3llIbazvSmZr2Ekm8E6pIo2Lj3rI-mjAG2-xFtNWDzLITHelU7Yl3Q-1bsle29h8S_tJXNyXQ37HIn4H-OzBGpwUYbjEq-B4Q",
        },
    ],
    tradable: true,
    tradelock: false,
    updated_at: "2022-10-18 08:46:45",
    wear: 0.068,
    ...overrides,
});

export const inventory = (items: InventoryItem[] = [inDepositItem(), depositableItem()]) =>
    ({ success: true, updatedAt: 1666082810, allowUpdate: true, data: items }) satisfies GetInventory.Response;
