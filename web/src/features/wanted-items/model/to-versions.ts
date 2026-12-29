import type { CatalogItem } from "./catalog-item";
import type { CatalogWears } from "./catalog-wears";

export const toVersions = (wears: CatalogWears | undefined): Array<CatalogItem> => {
    if (!wears) return [];
    return wears.phases.length > 0 ? wears.phases : wears.items;
};
