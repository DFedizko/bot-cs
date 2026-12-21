import { Skeleton } from "@/shared/ui/components/skeleton";
import type { ProfitChartViewModel } from "../../view-model/hooks/useProfitChart";
import { DashboardPanel } from "./dashboard-panel";
import { DashboardPanelHeader } from "./dashboard-panel-header";
import { PanelError } from "./panel-error";
import { PanelMessage } from "./panel-message";
import { ProfitChart } from "./profit-chart";

function ProfitContent(profit: ProfitChartViewModel) {
    if (profit.status === "loading")
        return <Skeleton aria-label="Loading the profit" className="min-h-0 flex-1 rounded-md" />;
    if (profit.status === "error")
        return <PanelError onRetry={profit.retry}>Couldn't load the profit of this period.</PanelError>;
    if (profit.status === "empty")
        return (
            <PanelMessage title="No trades credited in this period">
                The profit shows up once a trade is credited. Pick a longer period to see older trades.
            </PanelMessage>
        );
    return <ProfitChart {...profit} />;
}

export function ProfitPanel(profit: ProfitChartViewModel) {
    return (
        <DashboardPanel aria-labelledby="profit-title" className="lg:col-span-3">
            <DashboardPanelHeader>
                <h2 id="profit-title" className="text-heading text-ink">
                    Realized profit
                </h2>
                <p className="text-helper text-faint">per {profit.bucketLabel.toLowerCase()}</p>
            </DashboardPanelHeader>
            <ProfitContent {...profit} />
        </DashboardPanel>
    );
}
