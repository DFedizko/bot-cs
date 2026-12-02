import type { QueryHandler } from "@/packages/building-blocks/query-handler";
import { ListCatalogItemWearsQuery } from "./list-catalog-item-wears.query";
import type { ListCatalogItemWearsResponse } from "./list-catalog-item-wears.response";
import type { CatalogItemWearsDao } from "./catalog-item-wears.dao";

export class ListCatalogItemWearsQueryHandler implements QueryHandler<
    ListCatalogItemWearsQuery,
    ListCatalogItemWearsResponse
> {
    constructor(private readonly dao: CatalogItemWearsDao) {}

    subscribedTo(): string {
        return ListCatalogItemWearsQuery.QUERY_NAME;
    }

    handle({ marketHashName }: ListCatalogItemWearsQuery): Promise<ListCatalogItemWearsResponse> {
        return this.dao.listWearsOf(marketHashName);
    }
}
