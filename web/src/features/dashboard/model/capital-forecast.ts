import type { Currency } from "@/shared/model/currency/currency";
import type { ForecastGap } from "./forecast-gap";

export type ForecastMonth = { month: string; capitalCents: number; profitCents: number };

export type CapitalForecast = {
    startingCapitalCents: number;
    monthlyGrowthPpm: number | null;
    bars: ReadonlyArray<ForecastMonth>;
    gap: ForecastGap | null;
    currency: Currency;
};
