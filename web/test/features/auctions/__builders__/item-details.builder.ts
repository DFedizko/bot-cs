import type { ItemDetails } from "@/features/auctions/model/activity/item-details";

export const itemDetailsBuilder = (overrides: Partial<ItemDetails> = {}): ItemDetails => ({
    imageUrl: null,
    type: null,
    rarity: null,
    wearName: null,
    wearFloat: null,
    stickers: null,
    fadePercentage: null,
    bluePercentage: null,
    ...overrides,
});
