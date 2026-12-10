import { FIRST_PAGE, DEFAULT_PAGE_SIZE } from "@/packages/building-blocks/pagination";
import type { ListTradeRecordsResponse } from "../../application/list-trade-records/list-trade-records.response";
import { TRADE_RECORD_EXAMPLE } from "./trade-record.example";

export const TRADE_RECORDS_PAGE = {
    items: [TRADE_RECORD_EXAMPLE],
    page: FIRST_PAGE,
    pageSize: DEFAULT_PAGE_SIZE,
    total: 1,
} satisfies ListTradeRecordsResponse;
