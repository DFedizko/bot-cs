import type { ByMykelSkinSpecialNote } from "./bymykel-skin";
import type { ByMykelCollectionRef, ByMykelCrateRef, ByMykelOriginalImage } from "./bymykel-item-refs";
import type { ByMykelItemRarity } from "./bymykel-item-rarity";

export type ByMykelStickerType = "Event" | "Other" | "Team" | "Autograph";

export type ByMykelStickerEffect = "Other" | "Foil" | "Holo" | "Gold" | "Glitter" | "Lenticular" | "Embroidered";

export interface ByMykelStickerTournament {
    id: number;
    name: string;
}

export interface ByMykelStickerTeam {
    id: number;
    tag: string;
    geo?: string;
    name: string;
}

export interface ByMykelStickerPlayer {
    id: number;
    name: string | number;
    code: string | number;
    dob: string;
    geo: string;
}

export interface ByMykelSticker {
    id: string;
    name: string;
    description: string;
    def_index: string;
    rarity: ByMykelItemRarity;
    crates: ByMykelCrateRef[];
    collections: ByMykelCollectionRef[];
    type: ByMykelStickerType;
    market_hash_name: string | null;
    effect: ByMykelStickerEffect;
    tournament?: ByMykelStickerTournament;
    team?: ByMykelStickerTeam;
    player?: ByMykelStickerPlayer;
    special_notes?: ByMykelSkinSpecialNote[];
    image: string;
    original: ByMykelOriginalImage & { name: string };
}
