import type { TradeWithdrawalItem } from "@/contexts/delivery/infrastructure/http/csgoempire/types/trade-withdrawal";

export const FADE_ITEM = {
    market_name: "★ Flip Knife | Fade (Factory New)",
    fade_percentage: "97.50000000000000",
    blue_percentage: null,
    stickers: [],
    keychains: [],
} satisfies Partial<TradeWithdrawalItem>;

export const BLUE_ITEM = {
    market_name: "AK-47 | Case Hardened (Field-Tested)",
    fade_percentage: null,
    blue_percentage: "62.40000000000000",
    stickers: [],
    keychains: [],
} satisfies Partial<TradeWithdrawalItem>;

export const FOUR_STICKERS_ITEM = {
    market_name: "AK-47 | Redline (Field-Tested)",
    stickers: [0, 1, 2, 3].map((slot) => ({ name: "Sticker | Crown (Foil)", slot, stickerId: 4001 })),
} satisfies Partial<TradeWithdrawalItem>;

export const SKIPPED_SLOT_ITEM = {
    market_name: "AK-47 | Redline (Field-Tested)",
    stickers: [
        { name: "Sticker | Crown (Foil)", slot: 0, stickerId: 4001 },
        { name: "Sticker | Howling Dawn", slot: 2, stickerId: 4002, offsetX: 0.25, offsetY: -0.5 },
    ],
    keychains: [{ name: "Charm | Lil' Ava", slot: 0, keychainId: 12 }],
} satisfies Partial<TradeWithdrawalItem>;

export const DOCUMENTED_STICKERS_ITEM = {
    market_name: "AK-47 | Redline (Field-Tested)",
    stickers: [
        { sticker_id: 4001, wear: 0.1, name: "Sticker | Crown (Foil)", image: "https://example.com/crown.png" },
        { wear: null, name: "Sticker | Howling Dawn", image: "https://example.com/howling-dawn.png" },
    ],
} satisfies Partial<TradeWithdrawalItem>;

export const DOPPLER_ITEM = {
    market_name: "★ Karambit | Doppler (Factory New) - Phase 2",
    stickers: [],
    keychains: [],
} satisfies Partial<TradeWithdrawalItem>;

export const BAD_DETAILS_ITEM = {
    market_name: "AK-47 | Redline (Field-Tested)",
    fade_percentage: "97.5%",
    blue_percentage: 62.4,
    stickers: [null, "a sticker", { slot: 1 }, { name: "Sticker | Crown (Foil)", slot: "0" }],
    keychains: { name: "Charm | Lil' Ava" },
} as unknown as Partial<TradeWithdrawalItem>;
