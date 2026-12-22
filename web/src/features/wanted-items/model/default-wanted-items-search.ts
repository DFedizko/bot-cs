import type { WantedItemsSearch } from "./wanted-items-search";

export const DEFAULT_WANTED_ITEMS_SEARCH: WantedItemsSearch = {
    filter: "all",
    sort: "recent",
    page: 1,
    pageSize: 18,
    view: "grid",
    q: "",
};
