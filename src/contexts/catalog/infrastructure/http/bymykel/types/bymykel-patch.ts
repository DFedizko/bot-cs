import type { ByMykelOriginalImage } from "./bymykel-item-refs";
import type { ByMykelItemRarity } from "./bymykel-item-rarity";

export interface ByMykelPatch {
    id: string;
    name: string;
    description: string;
    def_index: string;
    rarity: ByMykelItemRarity;
    market_hash_name: string;
    image: string;
    original: ByMykelOriginalImage & { name: string };
}
