import type { QueryHandler } from "@/packages/building-blocks/query-handler";
import { withDefaultPage } from "@/packages/building-blocks/pagination";
import { CycleReturn } from "../../domain/trade-metrics/cycle-return";
import type { TradeRecordDto, TradeRecordReading } from "../trade-record.dto";
import { DEFAULT_TRADE_RECORDS_SORT, ListTradeRecordsQuery, type TradeRecordReturn } from "./list-trade-records.query";
import type { ListTradeRecordsResponse } from "./list-trade-records.response";
import type { TradeRecordsDao } from "./trade-records.dao";

export class ListTradeRecordsQueryHandler implements QueryHandler<ListTradeRecordsQuery, ListTradeRecordsResponse> {
    private static readonly DAILY_RETURN: TradeRecordReturn = "dailyReturn";
    private static readonly ANNUALIZED_RETURN: TradeRecordReturn = "annualizedReturn";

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
        return { ...records, items: records.items.map((record) => this.withReturns(record, include)) };
    }

    private withReturns(
        { dailyReturnPpm, ...record }: TradeRecordReading,
        include: TradeRecordReturn[],
    ): TradeRecordDto {
        return {
            ...record,
            ...(include.includes(ListTradeRecordsQueryHandler.DAILY_RETURN) && { dailyReturnPpm }),
            ...(include.includes(ListTradeRecordsQueryHandler.ANNUALIZED_RETURN) && {
                annualizedReturnPpm: this.annualize(dailyReturnPpm),
            }),
        };
    }

    private annualize(dailyReturnPpm: number | null): number | null {
        return dailyReturnPpm === null ? null : CycleReturn.ofDaily(dailyReturnPpm).toAnnualizedPartsPerMillion();
    }
}
