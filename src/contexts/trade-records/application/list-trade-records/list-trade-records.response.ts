import type { Paginated } from "@/packages/building-blocks/paginated";
import type { TradeRecordDto } from "../trade-record.dto";

export type ListTradeRecordsResponse = Paginated<TradeRecordDto>;
