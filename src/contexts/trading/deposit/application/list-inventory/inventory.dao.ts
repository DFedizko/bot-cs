import type { Pagination } from "@/packages/building-blocks/pagination";
import type { ListInventoryResponse } from "./list-inventory.response";

export interface InventoryDao {
    list(accountId: number, pagination: Pagination): Promise<ListInventoryResponse>;
}
