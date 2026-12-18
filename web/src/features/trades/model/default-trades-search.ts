import { ALL_TRADES } from "./all-trades";
import type { TradesSearch } from "./trades-search";

export const DEFAULT_TRADES_SEARCH: TradesSearch = {
    status: ALL_TRADES,
    origin: ALL_TRADES,
    q: "",
    sort: "boughtAt",
    order: "desc",
    page: 1,
    pageSize: 20,
};
