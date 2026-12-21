import type { ProfitStatus } from "./profit-status";
import type { SectionStatus } from "./section-status";
import type { QueryState } from "./to-section-status";

const NO_TRADES = 0;

export type ProfitQueryState = {
    profit: QueryState;
    summary: SectionStatus;
    creditedTrades: number | undefined;
};

export function toProfitStatus({ profit, summary, creditedTrades }: ProfitQueryState): ProfitStatus {
    if (profit.isError) return "error";
    if (profit.isPending || summary === "loading") return "loading";
    return creditedTrades === NO_TRADES ? "empty" : "ready";
}
