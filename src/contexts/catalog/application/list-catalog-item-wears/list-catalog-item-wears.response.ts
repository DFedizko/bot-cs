import type { CatalogItemDto } from "../search-catalog-items/search-catalog-items.response";

export type ListCatalogItemWearsResponse = {
    items: CatalogItemDto[];
    phases: CatalogItemDto[];
};
