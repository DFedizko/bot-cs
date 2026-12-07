import type { ByMykelSkinSpecialNote } from "./bymykel-skin";
import type { ByMykelCrateRef, ByMykelOriginalImage } from "./bymykel-item-refs";
import type { ByMykelItemRarity } from "./bymykel-item-rarity";

export interface ByMykelGraffitiTint {
    id: string;
    name: string;
    hex_color: string;
}

export interface ByMykelGraffiti {
    id: string;
    name: string;
    description: string;
    def_index: string;
    tint: ByMykelGraffitiTint | null;
    rarity: ByMykelItemRarity;
    crates: ByMykelCrateRef[];
    market_hash_name: string | null;
    image: string;
    original: ByMykelOriginalImage & { name?: string; item_name?: string };
    color_index?: number;
    special_notes?: ByMykelSkinSpecialNote[];
}
