import type { VirtualRow } from "@/shared/lib/infinite-scroll/virtual-row";
import type { CatalogItem } from "./catalog-item";
import type { CatalogRow } from "./catalog-row";
import { toCatalogItemView } from "./to-catalog-item-view";

export const toCatalogRows = (rows: ReadonlyArray<VirtualRow<CatalogItem>>): Array<CatalogRow> =>
    rows.map(({ item, ...slot }) => ({ ...slot, item: item ? toCatalogItemView(item) : null }));
