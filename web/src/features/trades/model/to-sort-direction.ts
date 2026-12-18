import type { SortOrder } from "./sort-order";
import type { TradesSearch } from "./trades-search";
import type { TradesSortField } from "./trades-sort-field";

export type SortDirection = "ascending" | "descending" | "none";

const DIRECTIONS: Readonly<Record<SortOrder, SortDirection>> = { asc: "ascending", desc: "descending" };

export const toSortDirection = ({ sort, order }: TradesSearch, field: TradesSortField): SortDirection =>
    sort === field ? DIRECTIONS[order] : "none";
