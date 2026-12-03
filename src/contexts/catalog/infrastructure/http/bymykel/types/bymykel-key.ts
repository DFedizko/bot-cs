import type { ByMykelCrateRef, ByMykelOriginalImage } from "./bymykel-item-refs";

export interface ByMykelKey {
    id: string;
    name: string;
    description: string;
    def_index: string;
    crates: ByMykelCrateRef[];
    market_hash_name: string | null;
    marketable: boolean;
    image: string;
    original: ByMykelOriginalImage & { item_name: string };
}
