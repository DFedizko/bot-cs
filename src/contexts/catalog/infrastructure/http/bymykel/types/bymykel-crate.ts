import type { ByMykelSkinSpecialNote } from "./bymykel-skin";
import type { ByMykelOriginalImage } from "./bymykel-item-refs";
import type { ByMykelItemRarity } from "./bymykel-item-rarity";

export type ByMykelCrateType =
    | "Case"
    | "Souvenir"
    | "Sticker Capsule"
    | "Autograph Capsule"
    | "Graffiti"
    | "Pins"
    | "Music Kit Box"
    | "Patch Capsule"
    | "Souvenir Highlight";

export interface ByMykelCrateContent {
    id: string;
    name: string;
    rarity: { id: string; name: string; color: string };
    paint_index?: string | null;
    phase?: string | null;
    image: string;
}

export interface ByMykelCrateLootList {
    name: string;
    footer: string;
    image: string;
}

export interface ByMykelCrate {
    id: string;
    name: string;
    description: string | null;
    def_index: string;
    type: ByMykelCrateType | null;
    first_sale_date: string | null;
    rarity: ByMykelItemRarity;
    contains: ByMykelCrateContent[];
    contains_rare: ByMykelCrateContent[];
    market_hash_name: string | null;
    rental: boolean;
    image: string;
    model_player: string | null;
    loot_list: ByMykelCrateLootList | null;
    original: ByMykelOriginalImage & { item_name: string };
    special_notes?: ByMykelSkinSpecialNote[];
}
