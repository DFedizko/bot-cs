import type { ByMykelOriginalImage } from "./bymykel-item-refs";
import type { ByMykelItemRarity } from "./bymykel-item-rarity";

export interface ByMykelCollectible {
    id: string;
    name: string;
    description: string | null;
    def_index: string;
    rarity: ByMykelItemRarity;
    type: string | null;
    genuine: boolean;
    market_hash_name: string | null;
    image: string;
    original: ByMykelOriginalImage & { item_name: string };
    premier_season?: number;
}
