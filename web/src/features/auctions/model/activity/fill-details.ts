import type { ItemDetails } from "./item-details";

export function fillDetails(known: ItemDetails | null, found: ItemDetails | null): ItemDetails | null {
    if (!known || !found) return known ?? found;
    return {
        imageUrl: known.imageUrl ?? found.imageUrl,
        type: known.type ?? found.type,
        rarity: known.rarity ?? found.rarity,
        wearName: known.wearName ?? found.wearName,
        wearFloat: known.wearFloat ?? found.wearFloat,
        stickers: known.stickers ?? found.stickers,
        fadePercentage: known.fadePercentage ?? found.fadePercentage,
        bluePercentage: known.bluePercentage ?? found.bluePercentage,
    };
}
