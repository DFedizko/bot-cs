import type { DashboardViewModel } from "../view-model/useDashboardViewModel";
import { DashboardToolbar } from "./components/dashboard-toolbar";
import { ForecastPanel } from "./components/forecast-panel";
import { ProfitPanel } from "./components/profit-panel";
import { SummaryCards } from "./components/summary-cards";

export function DashboardView({ period, cards, profit, forecast }: DashboardViewModel) {
    return (
        <section
            aria-label="Dashboard"
            className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-3 max-xl:relative md:p-4 lg:p-6 xl:overflow-hidden"
        >
            <DashboardToolbar {...period} />
            <SummaryCards {...cards} />
            <div className="grid gap-4 xl:min-h-0 xl:flex-1 xl:grid-rows-2">
                <ProfitPanel {...profit} />
                <ForecastPanel {...forecast} />
            </div>
        </section>
    );
}
