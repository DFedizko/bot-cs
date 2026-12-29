import type {
    ActiveDeposit,
    ActiveTradesWithdrawal,
    GetActiveTrades,
} from "@/contexts/trading/deposit/infrastructure/http/csgoempire/get-active-trades";

export const DEPOSIT_ID = 291452362;
export const DEPOSIT_ITEM_ID = 4209852853;
export const DEPOSIT_ASSET_ID = 4189826749;
export const DEPOSIT_MARKET_NAME = "AWP | Acheron (Factory New)";
export const BUYER_STEAM_ID = "76561198382602085";
export const BUYER_TRADE_URL = "https://steamcommunity.com/tradeoffer/new/?partner=422336357&token=hi";
export const DEPOSIT_TRADE_OFFER_ID = 22342312;
export const DEPOSIT_EXPIRES_AT = 1740426816;
export const DEPOSIT_VALUE = 499;
export const DEPOSIT_RECOMMENDED_CENTS = 281;
const ITEM_RECOMMENDED_COINS = 2.85;
export const DEPOSIT_UPDATED_AT = "2025-02-26 00:03:03";
export const DEPOSIT_UPDATED_AT_MS = Date.parse("2025-02-26T00:03:03.000Z");

export const activeDeposit = (overrides: Partial<ActiveDeposit> = {}): ActiveDeposit => ({
    id: DEPOSIT_ID,
    total_value: DEPOSIT_VALUE,
    item_id: DEPOSIT_ITEM_ID,
    item: {
        app_id: 730,
        context_id: 2,
        type: "Mil-Spec Grade Sniper Rifle",
        asset_id: DEPOSIT_ASSET_ID,
        blue_percentage: null,
        created_at: "2024-02-25 00:01:01",
        fade_percentage: null,
        full_position: 1,
        icon_url:
            "-9a81dlWLwJ2UUGcVs_nsVtzdOEdtWwKGZZLQHTxDZ7I56KU0Zwwo4NUX4oFJZEHLbXU5A1PIYQNqhpOSV-fRPasw8rsUFJ5KBFZv668FFQ1naTMdzwTtNrukteIkqT2MO_Uwz5Q6cYhibyXo4rw0VXmrkRtNmz2JoKVdlQ7NFvVrFTswrrqh5W1v8_BzXEx6yQ8pSGKJxS4xxs",
        id: DEPOSIT_ITEM_ID,
        is_commodity: false,
        market_name: DEPOSIT_MARKET_NAME,
        market_value: DEPOSIT_VALUE,
        name_color: "D2D2D2",
        position: null,
        preview_id: "44f1edad452a",
        price_is_unreliable: false,
        stickers: [],
        suggested_price: ITEM_RECOMMENDED_COINS,
        tradable: true,
        trade_exists: false,
        tradelock: false,
        updated_at: "2025-02-26 00:00:01",
        wear: 0.002,
    },
    status: 3,
    status_message: "Sending",
    tradeoffer_id: DEPOSIT_TRADE_OFFER_ID,
    metadata: {
        item_validation: { numWrongItemDetections: 0, validItemDetected: false },
        expires_at: DEPOSIT_EXPIRES_AT,
        trade_url: BUYER_TRADE_URL,
        item_inspected: true,
        partner: {
            steam_id: BUYER_STEAM_ID,
            steam_name: "exampleProfile",
            avatar: "https://avatars.steamstatic.com/60d676610e6303f1f5fde66f307dbe753fc91221.jpg",
            avatar_full: "https://avatars.steamstatic.com/60d676610e6303f1f5fde66f307dbe753fc91221_full.jpg",
            profile_url: `https://steamcommunity.com/profiles/${BUYER_STEAM_ID}`,
            timecreated: 171313223,
            steam_level: 10,
        },
        auction_number_of_bids: 0,
    },
    created_at: "2025-02-26 00:02:02",
    updated_at: DEPOSIT_UPDATED_AT,
    suggested_price: DEPOSIT_RECOMMENDED_CENTS,
    ...overrides,
});

export const activeWithdrawal = (): ActiveTradesWithdrawal => ({
    id: 26666321,
    total_value: 245,
    item_id: 221232898,
    item: {
        market_name: "MAC-10 | Allure (Factory New)",
        market_value: 7,
        icon_url:
            "-9a81dlWLwJ2UUGcVs_nsVtzdOEdtWwKGZZLQHTxDZ7I56KU0Zwwo4NUX4oFJZEHLbXH5ApeO4YmlhxYQknCRvCo04DEVlxkKgpou7umeldf0Ob3fDxBvYyJlYyAkvb4MrXVqXlU6sB9teXI8oThxlbn_UE6Mm72dYOUcwZvaFzT_1G8kunq0ZK47pXAm3dhvSkg5WGdwUIQeIw7",
        id: 221232898,
        is_commodity: false,
        name_color: "D2D2D2",
        price_is_unreliable: false,
        suggested_price: 245,
    },
    status: 3,
    status_message: "Sending",
    tradeoffer_id: 221232898,
    metadata: {
        item_validation: { numWrongItemDetections: 0, validItemDetected: false },
        expires_at: 1723212836,
        auction_number_of_bids: 0,
    },
    created_at: "2025-02-25 08:08:08",
    updated_at: "2025-02-25 09:09:09",
});

export const activeTrades = (deposits: ActiveDeposit[] = [activeDeposit()]) =>
    ({ success: true, data: { deposits, withdrawals: [activeWithdrawal()] } }) satisfies GetActiveTrades.Response;
