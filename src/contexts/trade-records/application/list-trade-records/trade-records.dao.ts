import type { Pagination } from "@/packages/building-blocks/pagination";
import type { Paginated } from "@/packages/building-blocks/paginated";
import type { TradeRecordReading } from "../trade-record.dto";
import type { TradeRecordsFilters, TradeRecordsSort } from "./list-trade-records.query";

export type TradeRecordsCriteria = {
    filters?: TradeRecordsFilters;
    sort: TradeRecordsSort;
};

export interface TradeRecordsDao {
    list(criteria: TradeRecordsCriteria, pagination: Pagination): Promise<Paginated<TradeRecordReading>>;
}
