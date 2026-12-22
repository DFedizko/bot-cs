import type { ProfitStatus } from "./profit-status";
import type { SectionStatus } from "./section-status";
import type { QueryState } from "./to-section-status";

const NO_TRADES = 0;

export type ProfitQueryState = {
    profit: QueryState;
    summary: SectionStatus;
    creditedTrades: number | undefined;
    isPlaceholder: boolean;
};

export function toProfitStatus({ profit, summary, creditedTrades, isPlaceholder }: ProfitQueryState): ProfitStatus {
    if (profit.isError) return "error";
    if (profit.isPending || summary === "loading") return "loading";
    if (creditedTrades !== NO_TRADES) return "ready";
    return isPlaceholder ? "loading" : "empty";
}
