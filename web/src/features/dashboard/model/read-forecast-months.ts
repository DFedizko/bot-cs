import { DEFAULT_DASHBOARD_SEARCH } from "./default-dashboard-search";
import { FORECAST_MONTH_CHOICES } from "./forecast-month-choices";
import type { ForecastMonths } from "./forecast-months";

export const readForecastMonths = (value: unknown): ForecastMonths =>
    FORECAST_MONTH_CHOICES.find((months) => months === Number(value)) ?? DEFAULT_DASHBOARD_SEARCH.months;
