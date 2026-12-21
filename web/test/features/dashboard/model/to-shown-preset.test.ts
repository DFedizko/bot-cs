import { describe, expect, it } from "bun:test";
import { toShownPreset } from "@/features/dashboard/model/to-shown-preset";

const NOW = new Date("2026-12-21T15:30:00-03:00");
const MONTHS = 12;

describe("toShownPreset", () => {
    it("Should show the chosen preset", () => {
        expect(toShownPreset({ period: "this-year", months: MONTHS }, NOW)).toBe("this-year");
    });

    it("Should show a custom period that starts by now", () => {
        const search = {
            period: "custom",
            from: "2026-12-05T13:00:00.000Z",
            to: "2026-12-10T21:45:00.000Z",
            months: MONTHS,
        } as const;

        expect(toShownPreset(search, NOW)).toBe("custom");
    });

    it("Should show this month for a custom period that starts in the future", () => {
        const search = {
            period: "custom",
            from: "2027-01-01T03:00:00.000Z",
            to: "2027-01-05T03:00:00.000Z",
            months: MONTHS,
        } as const;

        expect(toShownPreset(search, NOW)).toBe("this-month");
    });
});
