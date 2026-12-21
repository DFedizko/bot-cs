import { CapitalForecast, ForecastGap } from "@/contexts/trade-records/domain/trade-metrics/capital-forecast";
import {
    TradesPerformance,
    type CreditedTrade,
} from "@/contexts/trade-records/domain/trade-metrics/trades-performance";

const DAY_MS = 86_400_000;
const STARTING_CAPITAL_CENTS = 100_000;
const THREE_MONTHS = 3;
const MONTHLY_AT_1_PERCENT_DAILY_PPM = 353_449;

const trade = (overrides: Partial<CreditedTrade> = {}): CreditedTrade => ({
    costCents: 10_000,
    profitCents: 201,
    cycleTimeMs: 2 * DAY_MS,
    ...overrides,
});

const forecastFor = (trades: CreditedTrade[], months = THREE_MONTHS) =>
    CapitalForecast.of({
        startingCapitalCents: STARTING_CAPITAL_CENTS,
        performance: TradesPerformance.of(trades),
        months,
    });

const forecastOf = (trades: CreditedTrade[], months = THREE_MONTHS) => forecastFor(trades, months).toPrimitives();

describe("CapitalForecast", () => {
    it("Should compound the daily return over an average month into the monthly growth", () => {
        const forecast = forecastOf([trade()]);

        expect(forecast.monthlyGrowthPpm).toBe(MONTHLY_AT_1_PERCENT_DAILY_PPM);
    });

    it("Should give one bar per future month with its expected capital and its profit", () => {
        const forecast = forecastOf([trade()]);

        expect(forecast.bars).toEqual([
            { monthsAhead: 1, capitalCents: 135_345, profitCents: 35_345 },
            { monthsAhead: 2, capitalCents: 183_182, profitCents: 83_182 },
            { monthsAhead: 3, capitalCents: 247_928, profitCents: 147_928 },
        ]);
    });

    it("Should give as many bars as months asked for", () => {
        const forecast = forecastOf([trade()], 12);

        expect(forecast.bars).toHaveLength(12);
    });

    it("Should shrink the capital when the trades lose money", () => {
        const forecast = forecastOf([trade({ profitCents: -199 })]);

        expect(forecast.bars[0]?.capitalCents).toBeLessThan(STARTING_CAPITAL_CENTS);
    });

    it("Should keep the starting capital and forecast nothing without a credited trade with a known cost", () => {
        const forecast = forecastOf([trade({ costCents: null, profitCents: null })]);

        expect(forecast).toEqual({
            startingCapitalCents: STARTING_CAPITAL_CENTS,
            monthlyGrowthPpm: null,
            bars: [],
            gap: ForecastGap.NO_CREDITED_TRADE_WITH_COST,
        });
    });

    it("Should forecast nothing when the trades with a cost have no cycle time", () => {
        const forecast = forecastOf([trade({ cycleTimeMs: null })]);

        expect([forecast.bars, forecast.gap]).toEqual([[], ForecastGap.UNKNOWN_CYCLE_TIME]);
    });

    it("Should have no gap when it forecasts", () => {
        const forecast = forecastOf([trade()]);

        expect(forecast.gap).toBeNull();
    });

    it("Should equal another forecast of the same capital, performance and months", () => {
        expect(forecastFor([trade()]).equals(forecastFor([trade()]))).toBe(true);
    });

    it("Should differ from a forecast over other months", () => {
        expect(forecastFor([trade()]).equals(forecastFor([trade()], 12))).toBe(false);
    });

    it("Should be immutable", () => {
        expect(Object.isFrozen(forecastFor([trade()]))).toBe(true);
    });
});
