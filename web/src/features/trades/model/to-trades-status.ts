import { ALL_TRADES } from "./all-trades";
import { DEFAULT_TRADES_SEARCH } from "./default-trades-search";
import type { TradesSearch } from "./trades-search";

export type TradesStatus = "loading" | "error" | "empty" | "no-match" | "ready";

type TradesQueryState = {
    isPending: boolean;
    isError: boolean;
    total: number | undefined;
    search: TradesSearch;
};

const NO_TRADES = 0;

const isFiltered = ({ status, origin, q }: TradesSearch) =>
    status !== ALL_TRADES || origin !== ALL_TRADES || q.trim() !== DEFAULT_TRADES_SEARCH.q;

export function toTradesStatus({ isPending, isError, total, search }: TradesQueryState): TradesStatus {
    if (isError) return "error";
    if (isPending || total === undefined) return "loading";
    if (total > NO_TRADES) return "ready";
    return isFiltered(search) ? "no-match" : "empty";
}
