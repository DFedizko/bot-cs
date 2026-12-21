import { describe, expect, it } from "bun:test";
import { forecastMockCapital } from "@/shared/adapters/mock-bot-api/forecast-mock-capital";
import { creditedMockTradeBuilder } from "./__builders__/credited-mock-trade.builder";

const DECEMBER = {
    accountId: "6528461",
    timeZone: "UTC",
    from: Date.parse("2026-12-01T03:00:00.000Z"),
    to: Date.parse("2026-12-21T18:30:00.000Z"),
};
const INPUT = { freeBalanceCents: 100_000, months: 2, now: new Date("2026-12-21T18:30:00.000Z") };

describe("forecastMockCapital", () => {
    it("Should compound the daily return into a bar for each coming month", () => {
        const forecast = forecastMockCapital([creditedMockTradeBuilder()], DECEMBER, INPUT);

        expect(forecast.bars.map(({ month, monthsAhead }) => [month, monthsAhead])).toEqual([
            ["2027-01", 1],
            ["2027-02", 2],
        ]);
    });

    it("Should say why there is no forecast without a credited trade", () => {
        expect(forecastMockCapital([], DECEMBER, INPUT)).toMatchObject({
            startingCapitalCents: 100_000,
            bars: [],
            gap: "no_credited_trade_with_cost",
        });
    });
});
