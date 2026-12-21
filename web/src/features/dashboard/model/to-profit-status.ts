import type { ProfitStatus } from "./profit-status";

const NO_TRADES = 0;

export type ProfitQueryState = { isPending: boolean; isError: boolean; creditedTrades: number | undefined };

export function toProfitStatus({ isPending, isError, creditedTrades }: ProfitQueryState): ProfitStatus {
    if (isError) return "error";
    if (isPending || creditedTrades === undefined) return "loading";
    return creditedTrades === NO_TRADES ? "empty" : "ready";
}
