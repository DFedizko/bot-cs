import type { Paginated } from "@/packages/building-blocks/paginated";
import type { DopplerPhase } from "@/contexts/shared-kernel/domain/doppler-phase";
import type { ItemRarity } from "@/contexts/shared-kernel/domain/item-rarity";
import type { ItemType } from "@/contexts/shared-kernel/domain/item-type";
import type { WearName } from "@/contexts/shared-kernel/domain/wear-name";

export type CatalogItemDto = {
    type: ItemType;
    marketHashName: string;
    name: string;
    rarity: ItemRarity | null;
    imageUrl: string;
    weapon: string | null;
    skin: string | null;
    wear: WearName | null;
    stattrak: boolean | null;
    souvenir: boolean | null;
    phase: DopplerPhase | null;
};

export type SearchCatalogItemsResponse = Paginated<CatalogItemDto>;
