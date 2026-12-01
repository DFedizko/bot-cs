import type { CatalogPage } from "./catalog-page";
import type { CatalogRow, CatalogRowSlot } from "./catalog-row";
import { findCatalogItem } from "./find-catalog-item";
import { toCatalogItemView } from "./to-catalog-item-view";

export const toCatalogRows = (
    slots: ReadonlyArray<CatalogRowSlot>,
    pages: ReadonlyArray<CatalogPage>,
): Array<CatalogRow> =>
    slots.map(({ index, start, size }) => {
        const item = findCatalogItem(pages, index);
        return { index, start, size, item: item ? toCatalogItemView(item) : null };
    });
