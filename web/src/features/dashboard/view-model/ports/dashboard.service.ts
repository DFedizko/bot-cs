import { definePort } from "@/shared/lib/define-port";
import type { Currency } from "@/shared/model/currency/currency";
import type { CapitalForecast } from "../../model/capital-forecast";
import type { DashboardPeriod } from "../../model/dashboard-period";
import type { ForecastMonths } from "../../model/forecast-months";
import type { ProfitTimeline } from "../../model/profit-timeline";
import type { TradesSummary } from "../../model/trades-summary";

const DASHBOARD_SERVICE_PORT = "DashboardService";

export interface DashboardService {
    summarize: (accountId: string, period: DashboardPeriod, currency: Currency) => Promise<TradesSummary>;
    chartProfit: (accountId: string, period: DashboardPeriod, currency: Currency) => Promise<ProfitTimeline>;
    forecast: (
        accountId: string,
        period: DashboardPeriod,
        months: ForecastMonths,
        currency: Currency,
    ) => Promise<CapitalForecast>;
}

export const { Provider: DashboardServiceProvider, usePort: useDashboardService } =
    definePort<DashboardService>(DASHBOARD_SERVICE_PORT);
