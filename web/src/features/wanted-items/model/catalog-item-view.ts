import type { AddedMark } from "./added-mark";
import type { DopplerPhase } from "@/shared/model/doppler-phase/doppler-phase";
import type { RarityTone } from "@/shared/model/rarity/rarity-tone";
import type { Rarity } from "@/shared/model/rarity/rarity";
import type { Wear } from "@/shared/model/wear/wear";

export type CatalogItemView = {
    name: string;
    title: string;
    kind: string;
    caption: string;
    rarity: Rarity | null;
    tone: RarityTone | null;
    imageUrl: string;
    wear: Wear | null;
    stattrak: boolean;
    souvenir: boolean;
    phase: DopplerPhase | null;
    added: AddedMark | null;
};
