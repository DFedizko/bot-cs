import type { ItemDetails } from "@/contexts/shared-kernel/events/item-details";

export class DetailsFiller {
    private static readonly UNKNOWN: ItemDetails = {
        imageUrl: null,
        type: null,
        rarity: null,
        wearName: null,
        wearFloat: null,
        stickers: null,
        fadePercentage: null,
        bluePercentage: null,
    };

    static fill(known: ItemDetails | null, found: Partial<ItemDetails> | null | undefined): ItemDetails | null {
        if (!found) return known;
        const { imageUrl, type, rarity, wearName, wearFloat, stickers, fadePercentage, bluePercentage } =
            known ?? DetailsFiller.UNKNOWN;
        return {
            imageUrl: imageUrl ?? found.imageUrl ?? null,
            type: type ?? found.type ?? null,
            rarity: rarity ?? found.rarity ?? null,
            wearName: wearName ?? found.wearName ?? null,
            wearFloat: wearFloat ?? found.wearFloat ?? null,
            stickers: stickers ?? found.stickers ?? null,
            fadePercentage: fadePercentage ?? found.fadePercentage ?? null,
            bluePercentage: bluePercentage ?? found.bluePercentage ?? null,
        };
    }
}
