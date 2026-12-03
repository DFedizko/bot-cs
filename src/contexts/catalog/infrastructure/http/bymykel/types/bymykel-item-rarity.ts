export type ByMykelItemRarityId =
    | "rarity_default"
    | "rarity_common"
    | "rarity_common_highlight"
    | "rarity_rare"
    | "rarity_mythical"
    | "rarity_legendary"
    | "rarity_ancient"
    | "rarity_contraband"
    | "rarity_rare_character"
    | "rarity_mythical_character"
    | "rarity_legendary_character"
    | "rarity_ancient_character";

export interface ByMykelItemRarity {
    id: ByMykelItemRarityId;
    name: string;
    color: string;
}
