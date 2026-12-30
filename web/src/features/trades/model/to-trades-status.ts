import type { TradesQuery } from "./trades-query";

export type TradesStatus = "loading" | "error" | "empty" | "no-match" | "ready";

type TradesQueryState = {
    isPending: boolean;
    isError: boolean;
    isPlaceholderData: boolean;
    total: number | undefined;
    query: TradesQuery;
};

const NO_TRADES = 0;

const isFiltered = ({ status, origin, search }: TradesQuery) =>
    status !== undefined || origin !== undefined || search !== undefined;

export function toTradesStatus({
    isPending,
    isError,
    isPlaceholderData,
    total,
    query,
}: TradesQueryState): TradesStatus {
    if (isError && total === undefined) return "error";
    if (isPending || total === undefined) return "loading";
    if (total > NO_TRADES) return "ready";
    return isPlaceholderData || isFiltered(query) ? "no-match" : "empty";
}
