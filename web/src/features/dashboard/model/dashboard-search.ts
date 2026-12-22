import type { ForecastMonths } from "./forecast-months";
import type { PeriodPreset } from "./period-preset";

export type DashboardSearch = {
    period: PeriodPreset;
    from?: string;
    to?: string;
    months: ForecastMonths;
};
