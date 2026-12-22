import type { Currency } from "@/shared/model/currency/currency";
import type { MockCapitalForecast, MockProfitTimeline, MockTradesSummary } from "./mock-dashboard";
import { toMockMinorUnits } from "./to-mock-minor-units";

export const SHOW_MOCK_DASHBOARD_IN = {
    summary: (summary: MockTradesSummary, currency: Currency): MockTradesSummary => ({
        ...summary,
        totalProfitCents: toMockMinorUnits(summary.totalProfitCents, currency),
        openTradesCostCents: toMockMinorUnits(summary.openTradesCostCents, currency),
        currency,
    }),
    profit: (timeline: MockProfitTimeline, currency: Currency): MockProfitTimeline => ({
        ...timeline,
        buckets: timeline.buckets.map(({ bucket, profitCents }) => ({
            bucket,
            profitCents: toMockMinorUnits(profitCents, currency),
        })),
        currency,
    }),
    forecast: (forecast: MockCapitalForecast, currency: Currency): MockCapitalForecast => ({
        ...forecast,
        freeBalanceCents: toMockMinorUnits(forecast.freeBalanceCents, currency),
        openTradesCostCents: toMockMinorUnits(forecast.openTradesCostCents, currency),
        startingCapitalCents: toMockMinorUnits(forecast.startingCapitalCents, currency),
        bars: forecast.bars.map(({ month, monthsAhead, capitalCents, profitCents }) => ({
            month,
            monthsAhead,
            capitalCents: toMockMinorUnits(capitalCents, currency),
            profitCents: toMockMinorUnits(profitCents, currency),
        })),
        currency,
    }),
};
