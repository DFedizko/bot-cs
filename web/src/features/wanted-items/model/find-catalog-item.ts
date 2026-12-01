import type { CatalogItem } from "./catalog-item";
import type { CatalogPage } from "./catalog-page";
import { catalogPageOf } from "./catalog-page-of";
import { FIRST_CATALOG_PAGE } from "./first-catalog-page";

export function findCatalogItem(pages: ReadonlyArray<CatalogPage>, index: number): CatalogItem | undefined {
    const first = pages.at(0);
    if (!first) return undefined;
    const pageNumber = catalogPageOf(index, first.pageSize);
    const page = pages.find((each) => each.page === pageNumber);
    return page?.items[index - (pageNumber - FIRST_CATALOG_PAGE) * first.pageSize];
}
