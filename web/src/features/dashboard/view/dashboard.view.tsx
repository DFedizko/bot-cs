import type { DashboardViewModel } from "../view-model/useDashboardViewModel";
import { DashboardToolbar } from "./components/dashboard-toolbar";
import { ForecastPanel } from "./components/forecast-panel";
import { ProfitPanel } from "./components/profit-panel";
import { SummaryCards } from "./components/summary-cards";

export function DashboardView({ period, cards, profit, forecast }: DashboardViewModel) {
    return (
        <section aria-label="Dashboard" className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden p-6">
            <DashboardToolbar {...period} />
            <SummaryCards {...cards} />
            <div className="grid min-h-0 flex-1 grid-rows-2 gap-4 lg:grid-cols-5 lg:grid-rows-1">
                <ProfitPanel {...profit} />
                <ForecastPanel {...forecast} />
            </div>
        </section>
    );
}
