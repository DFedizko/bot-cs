import type { VirtualRow, VirtualSlot } from "@/shared/lib/infinite-scroll/virtual-row";
import type { CatalogItemView } from "./catalog-item-view";

export type CatalogRowSlot = VirtualSlot;

export type CatalogRow = VirtualRow<CatalogItemView>;
