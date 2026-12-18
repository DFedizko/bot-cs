import type { SortOrder } from "./sort-order";
import type { TradeOrigin } from "./trade-origin";
import type { TradeStatus } from "./trade-status";
import type { TradesSortField } from "./trades-sort-field";

export type TradesQuery = {
    page: number;
    pageSize: number;
    sort: TradesSortField;
    order: SortOrder;
    status?: TradeStatus;
    origin?: TradeOrigin;
    search?: string;
};
