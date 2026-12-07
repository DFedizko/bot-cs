import type { ByMykelCollectionRef, ByMykelOriginalImage } from "./bymykel-item-refs";
import type { ByMykelItemRarity } from "./bymykel-item-rarity";

export interface ByMykelAgentTeam {
    id: "terrorists" | "counter-terrorists";
    name: string;
}

export interface ByMykelAgent {
    id: string;
    name: string;
    description: string;
    def_index: string;
    rarity: ByMykelItemRarity;
    collections: ByMykelCollectionRef[];
    team: ByMykelAgentTeam;
    market_hash_name: string;
    image: string;
    model_player: string;
    original: ByMykelOriginalImage & { name: string };
}
