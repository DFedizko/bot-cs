import type { QueryHandler } from "@/packages/building-blocks/query-handler";
import { withDefaultPage } from "@/packages/building-blocks/pagination";
import { TradeRecordReturns } from "../trade-record-returns";
import { DEFAULT_TRADE_RECORDS_SORT, ListTradeRecordsQuery } from "./list-trade-records.query";
import type { ListTradeRecordsResponse } from "./list-trade-records.response";
import type { TradeRecordsDao } from "./trade-records.dao";

export class ListTradeRecordsQueryHandler implements QueryHandler<ListTradeRecordsQuery, ListTradeRecordsResponse> {
    constructor(private readonly dao: TradeRecordsDao) {}

    subscribedTo(): string {
        return ListTradeRecordsQuery.QUERY_NAME;
    }

    async handle({
        filters,
        sort = DEFAULT_TRADE_RECORDS_SORT,
        page,
        pageSize,
        include = [],
    }: ListTradeRecordsQuery): Promise<ListTradeRecordsResponse> {
        const records = await this.dao.list({ filters, sort }, withDefaultPage({ page, pageSize }));
        return { ...records, items: records.items.map((record) => TradeRecordReturns.showing(include, record)) };
    }
}
