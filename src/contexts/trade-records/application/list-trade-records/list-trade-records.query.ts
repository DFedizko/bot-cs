import { Query } from "@/packages/building-blocks/query";
import type { QueryOptions } from "@/packages/building-blocks/query-options";
import { DESCENDING, type Sort } from "@/packages/building-blocks/sort";
import type { TradeRecordOrigin } from "../../domain/trade-record/trade-record-origin";
import type { TradeRecordStatus } from "../../domain/trade-record/trade-record-status";
import type { ListTradeRecordsResponse } from "./list-trade-records.response";

export const TRADE_RECORDS_SORT_FIELDS = ["boughtAt", "soldAt", "return", "dailyReturn"] as const;

export type TradeRecordsSortField = (typeof TRADE_RECORDS_SORT_FIELDS)[number];

export type TradeRecordsSort = Sort<TradeRecordsSortField>;

export const DEFAULT_TRADE_RECORDS_SORT: TradeRecordsSort = { field: "boughtAt", order: DESCENDING };

export const TRADE_RECORD_RETURNS = ["dailyReturn", "annualizedReturn"] as const;

export type TradeRecordReturn = (typeof TRADE_RECORD_RETURNS)[number];

export type TradeRecordsFilters = {
    status?: TradeRecordStatus;
    accountId?: number;
    marketHashName?: string;
    origin?: TradeRecordOrigin;
};

export type ListTradeRecordsOptions = QueryOptions<TradeRecordsSortField, TradeRecordsFilters> & {
    include?: TradeRecordReturn[];
};

export class ListTradeRecordsQuery extends Query<ListTradeRecordsResponse> {
    static readonly QUERY_NAME = "list_trade_records";
    readonly page?: number;
    readonly pageSize?: number;
    readonly sort?: TradeRecordsSort;
    readonly filters?: TradeRecordsFilters;
    readonly include?: TradeRecordReturn[];

    constructor(props: ListTradeRecordsOptions) {
        super();
        this.page = props.page;
        this.pageSize = props.pageSize;
        this.sort = props.sort;
        this.filters = props.filters;
        this.include = props.include;
    }
}
