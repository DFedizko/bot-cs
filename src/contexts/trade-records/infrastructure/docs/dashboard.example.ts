import { BucketSize } from "../../application/time-bucket";
import { ForecastGap } from "../../domain/trade-metrics/capital-forecast";
import type { SummarizeTradesResponse } from "../../application/summarize-trades/summarize-trades.response";
import type { ShowProfitOverTimeResponse } from "../../application/show-profit-over-time/show-profit-over-time.response";
import type { ForecastCapitalResponse } from "../../application/forecast-capital/forecast-capital.response";

export const DASHBOARD_PERIOD_EXAMPLE = {
    accountId: "303119",
    from: "2026-11-01T03:00:00.000Z",
    to: "2026-12-01T03:00:00.000Z",
    timeZone: "America/Sao_Paulo",
    months: "12",
};

export const TRADES_SUMMARY_EXAMPLE: SummarizeTradesResponse = {
    creditedTrades: 42,
    tradesWithoutCost: 2,
    totalProfitCents: 18_250,
    averageReturnBps: 812,
    averageCycleTimeMs: 1_296_000_000,
    averageDailyReturnPpm: 5_214,
    openTradesCostCents: 64_300,
    openTradesWithoutCost: 1,
};

export const PROFIT_OVER_TIME_EXAMPLE: ShowProfitOverTimeResponse = {
    bucketSize: BucketSize.DAY,
    timeZone: DASHBOARD_PERIOD_EXAMPLE.timeZone,
    buckets: [
        { bucket: "2026-11-01", profitCents: 1_250 },
        { bucket: "2026-11-02", profitCents: 0 },
        { bucket: "2026-11-03", profitCents: -300 },
    ],
};

export const CAPITAL_FORECAST_EXAMPLE: ForecastCapitalResponse = {
    freeBalanceCents: 100_000,
    openTradesCostCents: 5_000,
    startingCapitalCents: 105_000,
    dailyReturnPpm: 10_000,
    monthlyGrowthPpm: 353_449,
    bars: [
        { month: "2027-01", monthsAhead: 1, capitalCents: 142_112, profitCents: 37_112 },
        { month: "2027-02", monthsAhead: 2, capitalCents: 192_341, profitCents: 87_341 },
    ],
    gap: null,
};

export const NO_FORECAST_EXAMPLE: ForecastCapitalResponse = {
    freeBalanceCents: 100_000,
    openTradesCostCents: 5_000,
    startingCapitalCents: 105_000,
    dailyReturnPpm: null,
    monthlyGrowthPpm: null,
    bars: [],
    gap: ForecastGap.NO_CREDITED_TRADE_WITH_COST,
};
