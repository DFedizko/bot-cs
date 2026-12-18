import type { Paginated } from "@/packages/building-blocks/paginated";
import type { TradeRecordDto } from "../trade-record.dto";
import type { CatalogDetailsDto } from "./catalog-details.gateway";

export type TradeRecordListItemDto = TradeRecordDto & {
    catalog: CatalogDetailsDto | null;
};

export type ListTradeRecordsResponse = Paginated<TradeRecordListItemDto>;
