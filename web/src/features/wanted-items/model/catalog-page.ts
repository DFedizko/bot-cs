import type { CatalogItem } from "./catalog-item";

export type CatalogPage = {
    items: Array<CatalogItem>;
    page: number;
    pageSize: number;
    total: number;
};
