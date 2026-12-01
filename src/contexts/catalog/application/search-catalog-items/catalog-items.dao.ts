import type { Pagination } from "@/packages/building-blocks/pagination";
import type { SearchCatalogItemsResponse } from "./search-catalog-items.response";

export type CatalogItemsCriteria = {
    text: string;
};

export interface CatalogItemsDao {
    search(criteria: CatalogItemsCriteria, pagination: Pagination): Promise<SearchCatalogItemsResponse>;
}
