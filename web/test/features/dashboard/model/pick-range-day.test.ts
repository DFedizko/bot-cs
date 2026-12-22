import { describe, expect, it } from "bun:test";
import { pickRangeDay } from "@/features/dashboard/model/pick-range-day";

const DECEMBER = 11;
const day = (date: number) => new Date(2026, DECEMBER, date);
const TIMES = { fromTime: "00:00", toTime: "23:59" };

describe("pickRangeDay", () => {
    it("Should start a new range when both ends are already picked", () => {
        expect(pickRangeDay({ ...TIMES, fromDay: day(1), toDay: day(3) }, day(9))).toEqual({
            ...TIMES,
            fromDay: day(9),
        });
    });

    it("Should end the range on a later day", () => {
        expect(pickRangeDay({ ...TIMES, fromDay: day(5) }, day(10))).toEqual({
            ...TIMES,
            fromDay: day(5),
            toDay: day(10),
        });
    });

    it("Should end the range on the start day itself", () => {
        expect(pickRangeDay({ ...TIMES, fromDay: day(5) }, day(5))).toEqual({
            ...TIMES,
            fromDay: day(5),
            toDay: day(5),
        });
    });

    it("Should swap the ends when the second day comes first", () => {
        expect(pickRangeDay({ ...TIMES, fromDay: day(5) }, day(2))).toEqual({
            ...TIMES,
            fromDay: day(2),
            toDay: day(5),
        });
    });
});
