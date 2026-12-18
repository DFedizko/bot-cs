import type { SortOrder } from "./sort-order";
import type { TradesSearch } from "./trades-search";
import type { TradesSortField } from "./trades-sort-field";

type TradesSort = { sort: TradesSortField; order: SortOrder };

const HIGHEST_FIRST: SortOrder = "desc";
const FLIPPED: Readonly<Record<SortOrder, SortOrder>> = { asc: "desc", desc: "asc" };

export function nextTradesSort({ sort, order }: TradesSearch, field: TradesSortField): TradesSort {
    return { sort: field, order: sort === field ? FLIPPED[order] : HIGHEST_FIRST };
}
