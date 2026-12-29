import { Skeleton } from "@/shared/ui/components/skeleton";
import type { DashboardViewModel } from "../../view-model/useDashboardViewModel";
import { PanelError } from "./panel-error";
import { SummaryCardItem } from "./summary-card-item";

const CARD_COUNT = 6;
const CARD_GRID = "grid shrink-0 grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6";

export function SummaryCards({ status, items, retry }: DashboardViewModel["cards"]) {
    if (status === "loading")
        return (
            <ul aria-busy aria-label="Loading the summary" className={CARD_GRID}>
                {Array.from({ length: CARD_COUNT }, (_, index) => (
                    <li key={index}>
                        <Skeleton className="h-24 rounded-lg" />
                    </li>
                ))}
            </ul>
        );
    if (status === "error")
        return (
            <div className="flex h-24 shrink-0 rounded-lg border border-line bg-surface-2">
                <PanelError onRetry={retry}>Couldn't load the summary of this period.</PanelError>
            </div>
        );
    return (
        <ul aria-label="Summary" className={CARD_GRID}>
            {items.map((card) => (
                <SummaryCardItem key={card.label} {...card} />
            ))}
        </ul>
    );
}
