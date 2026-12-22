import type { VirtualRow } from "@/shared/lib/infinite-scroll/virtual-row";
import type { CatalogItem } from "./catalog-item";
import type { CatalogRow } from "./catalog-row";
import { findAddedItem } from "./find-added-item";
import { toCatalogItemView } from "./to-catalog-item-view";
import type { WantedItem } from "./wanted-item";

export const toCatalogRows = (
    rows: ReadonlyArray<VirtualRow<CatalogItem>>,
    added: ReadonlyArray<WantedItem>,
): Array<CatalogRow> =>
    rows.map(({ item, ...slot }) => ({
        ...slot,
        item: item && toCatalogItemView(item, findAddedItem(added, item.marketHashName)),
    }));
