import type { ByMykelCollectionRef, ByMykelOriginalImage } from "./bymykel-item-refs";
import type { ByMykelItemRarity } from "./bymykel-item-rarity";

export interface ByMykelKeychain {
    id: string;
    name: string;
    description: string;
    def_index: string;
    icon_base: string;
    rarity: ByMykelItemRarity;
    collections: ByMykelCollectionRef[];
    market_hash_name: string;
    image: string;
    original: ByMykelOriginalImage & { loc_name: string };
}
