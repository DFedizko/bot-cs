import type { CapitalForecast } from "./capital-forecast";
import type { ForecastStatus } from "./forecast-status";

const NOT_FOUND = 404;

export type ForecastQueryState = {
    isPending: boolean;
    errorStatus: number | null;
    forecast: CapitalForecast | undefined;
};

export function toForecastStatus({ isPending, errorStatus, forecast }: ForecastQueryState): ForecastStatus {
    if (errorStatus === NOT_FOUND) return "balance-unknown";
    if (errorStatus !== null) return "error";
    if (isPending || !forecast) return "loading";
    return forecast.gap ? "no-forecast" : "ready";
}
