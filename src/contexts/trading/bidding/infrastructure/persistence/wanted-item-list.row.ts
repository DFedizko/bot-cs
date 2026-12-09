import type { CatalogDetailsDto } from "../../application/list-wanted-items/catalog-details.gateway";
import type { WantedItemRow } from "../daos/wanted-item.row";

export type WantedItemListRow = Omit<WantedItemRow, "accountId" | "updatedAt">;

export type WantedItemEntry = {
    row: WantedItemListRow;
    catalog: CatalogDetailsDto | null;
};
