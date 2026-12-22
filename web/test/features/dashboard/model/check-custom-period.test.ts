import { describe, expect, it } from "bun:test";
import { checkCustomPeriod } from "@/features/dashboard/model/check-custom-period";

const NOW = new Date("2026-12-21T15:30:00-03:00");
const DECEMBER = 11;
const day = (date: number) => new Date(2026, DECEMBER, date);

describe("checkCustomPeriod", () => {
    it("Should accept a period that starts before it ends and ends by now", () => {
        expect(checkCustomPeriod({ fromDay: day(5), fromTime: "10:00", toDay: day(21), toTime: "15:30" }, NOW)).toEqual(
            {
                period: { from: new Date("2026-12-05T10:00:00-03:00"), to: NOW },
                error: null,
            },
        );
    });

    it("Should refuse a period that ends in the future", () => {
        const { error } = checkCustomPeriod(
            { fromDay: day(5), fromTime: "10:00", toDay: day(21), toTime: "15:31" },
            NOW,
        );

        expect(error).toBe("The period can't end in the future");
    });

    it("Should refuse a period that starts after it ends", () => {
        const { error } = checkCustomPeriod(
            { fromDay: day(10), fromTime: "18:00", toDay: day(10), toTime: "09:00" },
            NOW,
        );

        expect(error).toBe("The period can't start after it ends");
    });

    it("Should ask for both days before it can be applied", () => {
        const { period, error } = checkCustomPeriod({ fromDay: day(10), fromTime: "00:00", toTime: "23:59" }, NOW);

        expect([period, error]).toEqual([null, "Pick a start and an end day"]);
    });

    it("Should ask for both times before it can be applied", () => {
        const { period, error } = checkCustomPeriod(
            { fromDay: day(5), fromTime: "", toDay: day(10), toTime: "09:00" },
            NOW,
        );

        expect([period, error]).toEqual([null, "Pick a start and an end time"]);
    });
});
