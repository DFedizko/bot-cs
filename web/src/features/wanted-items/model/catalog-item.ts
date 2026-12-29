import type { DopplerPhase } from "@/shared/model/doppler-phase/doppler-phase";
import type { Rarity } from "@/shared/model/rarity/rarity";
import type { Wear } from "@/shared/model/wear/wear";
import type { ItemType } from "./item-type";

export type CatalogItem = {
    type: ItemType;
    marketHashName: string;
    name: string;
    rarity: Rarity | null;
    imageUrl: string;
    weapon: string | null;
    skin: string | null;
    wear: Wear | null;
    stattrak: boolean | null;
    souvenir: boolean | null;
    phase: DopplerPhase | null;
};
