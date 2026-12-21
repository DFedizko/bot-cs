import { FORECAST_MONTH_CHOICES } from "./forecast-month-choices";
import type { ForecastMonthOption } from "./forecast-month-option";

export const FORECAST_MONTH_OPTIONS: ReadonlyArray<ForecastMonthOption> = FORECAST_MONTH_CHOICES.map((months) => ({
    value: String(months),
    label: `${months}M`,
    name: `${months} months`,
}));
