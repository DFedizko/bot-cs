import type { TradeRecord } from "./trade-record";

export type TradesPage = {
    items: Array<TradeRecord>;
    page: number;
    pageSize: number;
    total: number;
};
