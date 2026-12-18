import { CycleReturn } from "@/contexts/trade-records/domain/trade-metrics/cycle-return";
import { CycleTime } from "@/contexts/trade-records/domain/trade-metrics/cycle-time";
import { Profit } from "@/contexts/trade-records/domain/trade-metrics/profit";
import { Return } from "@/contexts/trade-records/domain/trade-metrics/return";
import { InstantCycleError } from "@/contexts/trade-records/domain/trade-metrics/errors/instant-cycle.error";

const DAY_MS = 86_400_000;
const YEAR_DAYS = 365;
const BOUGHT_AT = 0;
const DAILY_ONE_PERCENT_PPM = 10_000;
const DAILY_TEN_PERCENT_PPM = 100_000;

const returnOf = (costCents: number, revenueCents: number) =>
    Return.of(Profit.of({ costCents, revenueCents, final: true }), costCents);
const cycleOf = (days: number) => CycleTime.between(BOUGHT_AT, days * DAY_MS);

describe("CycleReturn", () => {
    it("Should compound the return into a daily return", () => {
        expect(CycleReturn.of(returnOf(100, 121), cycleOf(2)).toDailyPartsPerMillion()).toBe(100_000);
    });

    it("Should give the annualized return of the same compounding", () => {
        expect(CycleReturn.of(returnOf(100, 110), cycleOf(YEAR_DAYS)).toAnnualizedPartsPerMillion()).toBe(100_000);
    });

    it("Should give a daily loss for a trade sold below its cost", () => {
        expect(CycleReturn.of(returnOf(100, 81), cycleOf(2)).toDailyPartsPerMillion()).toBe(-100_000);
    });

    it("Should annualize a stored daily return with the same compounding", () => {
        expect(CycleReturn.ofDaily(DAILY_ONE_PERCENT_PPM).toAnnualizedPartsPerMillion()).toBe(36_783_434);
    });

    it("Should keep the daily return it was given", () => {
        expect(CycleReturn.ofDaily(DAILY_ONE_PERCENT_PPM).toDailyPartsPerMillion()).toBe(DAILY_ONE_PERCENT_PPM);
    });

    it("Should compound the daily return over any number of days", () => {
        expect(CycleReturn.ofDaily(DAILY_TEN_PERCENT_PPM).growthOver(2)).toBeCloseTo(0.21);
    });

    it("Should refuse a cycle that took no time", () => {
        expect(() => CycleReturn.of(returnOf(100, 110), cycleOf(0))).toThrow(InstantCycleError);
    });
});
