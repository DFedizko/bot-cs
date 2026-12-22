import type { CapitalForecast } from "./capital-forecast";
import type { ForecastStatus } from "./forecast-status";

const NOT_FOUND = 404;

export type ForecastQueryState = {
    isPending: boolean;
    errorStatus: number | null;
    forecast: CapitalForecast | undefined;
    isPlaceholder: boolean;
};

export function toForecastStatus({
    isPending,
    errorStatus,
    forecast,
    isPlaceholder,
}: ForecastQueryState): ForecastStatus {
    if (errorStatus === NOT_FOUND) return "balance-unknown";
    if (errorStatus !== null) return "error";
    if (isPending || !forecast) return "loading";
    if (!forecast.gap) return "ready";
    return isPlaceholder ? "loading" : "no-forecast";
}
