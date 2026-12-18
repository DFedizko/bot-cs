import type { QueryHandler } from "@/packages/building-blocks/query-handler";
import { withDefaultPage } from "@/packages/building-blocks/pagination";
import type { UserCurrency } from "@/contexts/shared-kernel/domain/user-currency";
import type { UserCurrencyConverter } from "../user-currency.converter";
import { DEFAULT_WANTED_ITEMS_SORT, ListWantedItemsQuery } from "./list-wanted-items.query";
import type { ListWantedItemsResponse, WantedItemDto } from "./list-wanted-items.response";
import type { WantedItemsDao } from "./wanted-items.dao";

export class ListWantedItemsQueryHandler implements QueryHandler<ListWantedItemsQuery, ListWantedItemsResponse> {
    constructor(
        private readonly dao: WantedItemsDao,
        private readonly converter: UserCurrencyConverter,
    ) {}

    subscribedTo(): string {
        return ListWantedItemsQuery.QUERY_NAME;
    }

    async handle({
        accountId,
        filters,
        sort = DEFAULT_WANTED_ITEMS_SORT,
        page,
        pageSize,
        currency,
    }: ListWantedItemsQuery): Promise<ListWantedItemsResponse> {
        const wantedItems = await this.dao.list({ accountId, filters, sort }, withDefaultPage({ page, pageSize }));
        return currency ? this.showIn(wantedItems, currency) : wantedItems;
    }

    private showIn(wantedItems: ListWantedItemsResponse, currency: UserCurrency): ListWantedItemsResponse {
        const items = wantedItems.items.map((item) => this.showItemIn(item, currency));
        return { ...wantedItems, items, currency };
    }

    private showItemIn(item: WantedItemDto, currency: UserCurrency): WantedItemDto {
        return { ...item, maxFor: this.converter.showMaxFor(item.maxFor, currency) };
    }
}
