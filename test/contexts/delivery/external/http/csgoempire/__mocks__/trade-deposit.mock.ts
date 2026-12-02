import type { TradePartner } from "@/contexts/delivery/infrastructure/http/csgoempire/types/trade-withdrawal";
import type { GetActiveTradesDeposit } from "@/contexts/delivery/infrastructure/http/csgoempire/get-active-trades";
import { ASSET_ID, MARKET_NAME } from "@/contexts/delivery/domain/__builders__/delivery.builder";
import { BUYER_STEAM_ID, BUYER_TRADE_URL, DEPOSIT_ID } from "@/contexts/delivery/domain/__builders__/sale.builder";

export const DEPOSIT_EXPIRES_AT_SECONDS = 1740432600;

export const buyerPartner = (overrides: Partial<TradePartner> = {}): TradePartner => ({
    steam_id: BUYER_STEAM_ID,
    steam_name: "buyerProfile",
    avatar: "https://avatars.steamstatic.com/60d676610e6303f1f5fde66f307dbe753fc91221.jpg",
    avatar_full: "https://avatars.steamstatic.com/60d676610e6303f1f5fde66f307dbe753fc91221_full.jpg",
    profile_url: `https://steamcommunity.com/profiles/${BUYER_STEAM_ID}`,
    timecreated: 171313223,
    steam_level: 10,
    ...overrides,
});

export const tradeDeposit = (overrides: Partial<GetActiveTradesDeposit> = {}): GetActiveTradesDeposit => ({
    id: DEPOSIT_ID,
    total_value: 700,
    item_id: 4209852853,
    item: {
        app_id: 730,
        context_id: 2,
        type: "Classified Rifle",
        asset_id: Number(ASSET_ID),
        blue_percentage: null,
        created_at: "2025-02-24 20:50:00",
        fade_percentage: null,
        full_position: 0,
        icon_url:
            "-9a81dlWLwJ2UUGcVs_nsVtzdOEdtWwKGZZLQHTxDZ7I56KU0Zwwo4NUX4oFJZEHLbXH5ApeO4YmlhxYQknCRvCo04DEVlxkKgpot621FA957P3dcjFH7c6Jh4uem_vnDKnUkmld_cBOhuDG_Zi7iQ2w_RU5Z26md4TDewQ-aF7ZrAC6wL-81pK9tZXPy3pr7yl243eLmgv3309_PudPMg",
        id: 4209852853,
        is_commodity: false,
        market_name: MARKET_NAME,
        market_value: 700,
        name_color: "D2D2D2",
        position: null,
        preview_id: "44f1edad452a",
        price_is_unreliable: false,
        stickers: [],
        suggested_price: 652,
        tradable: true,
        trade_exists: true,
        tradelock: false,
        updated_at: "2025-02-24 21:00:00",
        wear: 0.271,
    },
    status: 2,
    status_message: "Processing",
    tradeoffer_id: 0,
    metadata: {
        item_validation: { numWrongItemDetections: 0, validItemDetected: false },
        expires_at: DEPOSIT_EXPIRES_AT_SECONDS,
        trade_url: BUYER_TRADE_URL,
        item_inspected: true,
        partner: buyerPartner(),
        auction_number_of_bids: 2,
    },
    created_at: "2025-02-24 20:50:00",
    updated_at: "2025-02-24 21:00:00",
    suggested_price: 652,
    ...overrides,
});
