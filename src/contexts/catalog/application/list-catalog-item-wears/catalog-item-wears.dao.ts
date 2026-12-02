import type { ListCatalogItemWearsResponse } from "./list-catalog-item-wears.response";

export interface CatalogItemWearsDao {
    listWearsOf(marketHashName: string): Promise<ListCatalogItemWearsResponse>;
}
