import type { ByMykelItemRarityId } from "./bymykel-item-rarity";

export type ByMykelTradableRarityId = Exclude<ByMykelItemRarityId, "rarity_default">;

export type ByMykelItemEntry = {
    market_hash_name: string;
    name: string;
    rarity?: { id: ByMykelTradableRarityId };
    image: string;
};
