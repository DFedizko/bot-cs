import type { ItemDetails } from "@/contexts/shared-kernel/events/item-details";

export type CatalogDetailsDto = Pick<ItemDetails, "imageUrl" | "type" | "rarity" | "wearName">;

export type CatalogDetailsByName = ReadonlyMap<string, CatalogDetailsDto>;

export interface CatalogDetailsGateway {
    awaitLoading(): Promise<void>;
    findByNames(names: readonly string[]): Promise<CatalogDetailsByName>;
}
