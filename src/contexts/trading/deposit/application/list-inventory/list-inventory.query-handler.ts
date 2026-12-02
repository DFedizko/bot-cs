import type { QueryHandler } from "@/packages/building-blocks/query-handler";
import { withDefaultPage } from "@/packages/building-blocks/pagination";
import { ListInventoryQuery } from "./list-inventory.query";
import type { ListInventoryResponse } from "./list-inventory.response";
import type { InventoryDao } from "./inventory.dao";

export class ListInventoryQueryHandler implements QueryHandler<ListInventoryQuery, ListInventoryResponse> {
    constructor(private readonly dao: InventoryDao) {}

    subscribedTo(): string {
        return ListInventoryQuery.QUERY_NAME;
    }

    handle({ accountId, page, pageSize }: ListInventoryQuery): Promise<ListInventoryResponse> {
        return this.dao.list(accountId, withDefaultPage({ page, pageSize }));
    }
}
