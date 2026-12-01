import type { CatalogItemView } from "./catalog-item-view";

export type CatalogRowSlot = { index: number; start: number; size: number };

export type CatalogRow = CatalogRowSlot & { item: CatalogItemView | null };
