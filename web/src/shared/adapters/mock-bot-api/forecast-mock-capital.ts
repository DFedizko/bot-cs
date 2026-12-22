import { summarizeMockTrades } from "./summarize-mock-trades";
import type { MockCapitalForecast, MockDashboardPeriod } from "./mock-dashboard";
import type { MockTradeRecord } from "./mock-trade-record";

const PARTS_PER_MILLION = 1_000_000;
const DAYS_PER_YEAR = 365;
const MONTHS_PER_YEAR = 12;
const DAYS_PER_MONTH = DAYS_PER_YEAR / MONTHS_PER_YEAR;
const ONE = 1;
const MONTH_DIGITS = 2;
const PAD = "0";

type ForecastInput = { freeBalanceCents: number; months: number; now: Date };

const monthLabel = (now: Date, offset: number) => {
    const month = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + offset, ONE));
    return `${month.getUTCFullYear()}-${String(month.getUTCMonth() + ONE).padStart(MONTH_DIGITS, PAD)}`;
};

export function forecastMockCapital(
    records: ReadonlyArray<MockTradeRecord>,
    period: MockDashboardPeriod,
    { freeBalanceCents, months, now }: ForecastInput,
): MockCapitalForecast {
    const summary = summarizeMockTrades(records, period);
    const startingCapitalCents = freeBalanceCents + summary.openTradesCostCents;
    const daily = summary.averageDailyReturnPpm;
    const base = {
        freeBalanceCents,
        openTradesCostCents: summary.openTradesCostCents,
        startingCapitalCents,
        dailyReturnPpm: daily,
    };
    if (daily === null) return { ...base, monthlyGrowthPpm: null, bars: [], gap: "no_credited_trade_with_cost" };
    const growth = (ONE + daily / PARTS_PER_MILLION) ** DAYS_PER_MONTH;
    const bars = Array.from({ length: months }, (_, index) => {
        const capitalCents = Math.round(startingCapitalCents * growth ** (index + ONE));
        return {
            month: monthLabel(now, index + ONE),
            monthsAhead: index + ONE,
            capitalCents,
            profitCents: capitalCents - startingCapitalCents,
        };
    });
    return {
        ...base,
        monthlyGrowthPpm: Math.round((growth - ONE) * PARTS_PER_MILLION),
        bars,
        gap: null,
    };
}
