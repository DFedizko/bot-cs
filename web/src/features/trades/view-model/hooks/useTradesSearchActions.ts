import type { AllTrades } from "../../model/all-trades";
import { nextTradesSort } from "../../model/next-trades-sort";
import type { TradeOrigin } from "../../model/trade-origin";
import type { TradeStatus } from "../../model/trade-status";
import type { SearchChangeOptions, TradesSearch } from "../../model/trades-search";
import type { TradesSortField } from "../../model/trades-sort-field";

const FIRST_PAGE = 1;
const REPLACE_ENTRY: SearchChangeOptions = { replace: true };

export function useTradesSearchActions(
    search: TradesSearch,
    onSearchChange: (search: TradesSearch, options?: SearchChangeOptions) => void,
) {
    const restart = (change: Partial<TradesSearch>, options?: SearchChangeOptions) =>
        onSearchChange({ ...search, ...change, page: FIRST_PAGE }, options);
    return {
        selectStatus: (status: TradeStatus | AllTrades) => restart({ status }),
        selectOrigin: (origin: TradeOrigin | AllTrades) => restart({ origin }),
        searchSkins: (q: string) => restart({ q }, REPLACE_ENTRY),
        sortBy: (field: TradesSortField) => restart(nextTradesSort(search, field)),
        selectPageSize: (pageSize: number) => restart({ pageSize }),
        selectPage: (page: number) => onSearchChange({ ...search, page }),
    };
}
