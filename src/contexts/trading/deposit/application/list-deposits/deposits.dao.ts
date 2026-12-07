import type { Pagination } from "@/packages/building-blocks/pagination";
import type { ListDepositsResponse } from "./list-deposits.response";

export interface DepositsDao {
    list(accountId: number, pagination: Pagination): Promise<ListDepositsResponse>;
}
