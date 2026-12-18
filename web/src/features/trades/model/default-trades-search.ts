import type { TradesSearch } from "./trades-search";

export const DEFAULT_TRADES_SEARCH: TradesSearch = {
    status: "all",
    origin: "all",
    q: "",
    sort: "boughtAt",
    order: "desc",
    page: 1,
    pageSize: 20,
};
