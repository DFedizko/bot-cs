import type { ItemDetails } from "@/contexts/shared-kernel/events/item-details";

export const details = (overrides: Partial<ItemDetails> = {}): ItemDetails => ({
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
