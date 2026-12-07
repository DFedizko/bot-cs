import { Query } from "@/packages/building-blocks/query";
import type { ListInventoryResponse } from "./list-inventory.response";

type QueryProps = {
    accountId: number;
    page?: number;
    pageSize?: number;
};

export class ListInventoryQuery extends Query<ListInventoryResponse> {
    static readonly QUERY_NAME = "list_inventory";
    readonly accountId: number;
    readonly page?: number;
    readonly pageSize?: number;

    constructor({ accountId, page, pageSize }: QueryProps) {
        super();
        this.accountId = accountId;
        this.page = page;
        this.pageSize = pageSize;
    }
}
