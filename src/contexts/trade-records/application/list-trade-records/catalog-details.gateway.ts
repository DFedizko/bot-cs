import type { ItemRarity } from "@/contexts/shared-kernel/domain/item-rarity";

export type CatalogDetailsDto = {
    imageUrl: string;
    rarity: ItemRarity | null;
};

export type CatalogDetailsByName = ReadonlyMap<string, CatalogDetailsDto>;

export interface CatalogDetailsGateway {
    findByNames(names: string[]): Promise<CatalogDetailsByName>;
}
