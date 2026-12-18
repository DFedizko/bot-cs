import type { ForecastBar, ForecastGap } from "../../domain/trade-metrics/capital-forecast";

export type ForecastMonthDto = ForecastBar & {
    month: string;
};

export type ForecastCapitalResponse = {
    freeBalanceCents: number;
    openTradesCostCents: number;
    startingCapitalCents: number;
    dailyReturnPpm: number | null;
    monthlyGrowthPpm: number | null;
    bars: ForecastMonthDto[];
    gap: ForecastGap | null;
};
