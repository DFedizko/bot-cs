import type { QueryHandler } from "@/packages/building-blocks/query-handler";
import { withDefaultPage } from "@/packages/building-blocks/pagination";
import type { RarePatternLookup } from "@/contexts/catalog";
import { TradeRecordReturns, type TradeRecordReturn } from "../trade-record-returns";
import type { TradeRecordReading } from "../trade-record.dto";
import type { CatalogDetailsByName, CatalogDetailsGateway } from "./catalog-details.gateway";
import { DEFAULT_TRADE_RECORDS_SORT, ListTradeRecordsQuery } from "./list-trade-records.query";
import type { ListTradeRecordsResponse, TradeRecordListItemDto } from "./list-trade-records.response";
import type { TradeRecordsDao } from "./trade-records.dao";
import type { TradeRecordAmountsConverter } from "./trade-record-amounts.converter";
import type { UserCurrency } from "@/contexts/shared-kernel/domain/user-currency";

export class ListTradeRecordsQueryHandler implements QueryHandler<ListTradeRecordsQuery, ListTradeRecordsResponse> {
    constructor(
        private readonly dao: TradeRecordsDao,
        private readonly catalog: CatalogDetailsGateway,
        private readonly amounts: TradeRecordAmountsConverter,
        private readonly rarePatterns: RarePatternLookup,
    ) {}

    subscribedTo(): string {
        return ListTradeRecordsQuery.QUERY_NAME;
    }

    async handle({
        filters,
        sort = DEFAULT_TRADE_RECORDS_SORT,
        page,
        pageSize,
        include = [],
        currency,
    }: ListTradeRecordsQuery): Promise<ListTradeRecordsResponse> {
        const records = await this.dao.list({ filters, sort }, withDefaultPage({ page, pageSize }));
        const details = await this.catalog.findByNames(records.items.map(({ marketHashName }) => marketHashName));
        const items = records.items.map((record) => this.toItem(record, include, details));
        return currency ? this.showIn({ ...records, items }, currency) : { ...records, items };
    }

    private toItem(
        record: TradeRecordReading,
        include: readonly TradeRecordReturn[],
        details: CatalogDetailsByName,
    ): TradeRecordListItemDto {
        return {
            ...TradeRecordReturns.showing(include, record),
            rarePatterns: this.rarePatterns.findNames(record),
            catalog: details.get(record.marketHashName) ?? null,
        };
    }

    private showIn(page: ListTradeRecordsResponse, currency: UserCurrency): ListTradeRecordsResponse {
        return { ...page, items: page.items.map((item) => this.amounts.showIn(item, currency)), currency };
    }
}
