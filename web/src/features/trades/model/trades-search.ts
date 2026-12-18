import type { AllTrades } from "./all-trades";
import type { SortOrder } from "./sort-order";
import type { TradeOrigin } from "./trade-origin";
import type { TradeStatus } from "./trade-status";
import type { TradesSortField } from "./trades-sort-field";

export type SearchChangeOptions = { replace?: boolean };

export type TradesSearch = {
    status: TradeStatus | AllTrades;
    origin: TradeOrigin | AllTrades;
    q: string;
    sort: TradesSortField;
    order: SortOrder;
    page: number;
    pageSize: number;
};
