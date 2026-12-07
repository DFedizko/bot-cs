import type { ItemRarity } from "@/contexts/shared-kernel/domain/item-rarity";
import type { ItemType } from "@/contexts/shared-kernel/domain/item-type";

export type CatalogDetailsDto = {
    type: ItemType;
    imageUrl: string;
    rarity: ItemRarity | null;
    weapon: string | null;
    skin: string | null;
    wear: string | null;
    stattrak: boolean | null;
    souvenir: boolean | null;
};

export type CatalogDetailsByName = ReadonlyMap<string, CatalogDetailsDto>;

export interface CatalogDetailsGateway {
    findByNames(names: string[]): Promise<CatalogDetailsByName>;
}
