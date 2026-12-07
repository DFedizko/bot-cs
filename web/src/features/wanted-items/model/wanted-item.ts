import type { Rarity } from "@/shared/model/rarity/rarity";
import type { ItemType } from "./item-type";
import type { MaxFor } from "./max-for";

export type WantedItemCatalog = {
    type: ItemType;
    imageUrl: string;
    rarity: Rarity | null;
    weapon: string | null;
    skin: string | null;
    wear: string | null;
    stattrak: boolean | null;
    souvenir: boolean | null;
};

export type WantedItem = {
    name: string;
    maxFor: MaxFor;
    enabled: boolean;
    addedAt: string;
    catalog: WantedItemCatalog | null;
};
