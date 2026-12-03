import type { ByMykelOriginalImage } from "./bymykel-item-refs";
import type { ByMykelItemRarity } from "./bymykel-item-rarity";

export interface ByMykelMusicKit {
    id: string;
    name: string;
    description: string;
    def_index: string;
    rarity: ByMykelItemRarity;
    market_hash_name: string | null;
    exclusive: boolean;
    image: string;
    original: ByMykelOriginalImage & { name: string };
}
