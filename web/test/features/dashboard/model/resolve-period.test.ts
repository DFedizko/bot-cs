import { describe, expect, it } from "bun:test";
import { resolvePeriod } from "@/features/dashboard/model/resolve-period";
import type { DashboardSearch } from "@/features/dashboard/model/dashboard-search";

const NOW = new Date("2026-12-21T15:30:00-03:00");
const SUNDAY = 0;
const MONTHS = 12;

const searchOf = (period: DashboardSearch["period"], range: Partial<DashboardSearch> = {}): DashboardSearch => ({
    period,
    months: MONTHS,
    ...range,
});

const isoOf = ({ from, to }: { from: Date; to: Date }) => [from.toISOString(), to.toISOString()];

describe("resolvePeriod", () => {
    it.each([
        ["today", "2026-12-21T03:00:00.000Z", "2026-12-21T18:30:00.000Z"],
        ["last-24-hours", "2026-12-20T18:30:00.000Z", "2026-12-21T18:30:00.000Z"],
        ["this-week", "2026-12-20T03:00:00.000Z", "2026-12-21T18:30:00.000Z"],
        ["this-month", "2026-12-01T03:00:00.000Z", "2026-12-21T18:30:00.000Z"],
        ["this-year", "2026-01-01T03:00:00.000Z", "2026-12-21T18:30:00.000Z"],
        ["last-year", "2025-01-01T03:00:00.000Z", "2026-01-01T02:59:59.999Z"],
    ] as const)("Should resolve %s in local time", (period, from, to) => {
        expect(isoOf(resolvePeriod(searchOf(period), NOW, SUNDAY))).toEqual([from, to]);
    });

    it("Should start the week on the given day, even when it is later in the week than today", () => {
        const saturday = 6;

        expect(resolvePeriod(searchOf("this-week"), NOW, saturday).from.toISOString()).toBe("2026-12-19T03:00:00.000Z");
    });

    it("Should keep a custom period", () => {
        const range = { from: "2026-12-05T13:00:00.000Z", to: "2026-12-10T21:45:00.000Z" };

        expect(isoOf(resolvePeriod(searchOf("custom", range), NOW, SUNDAY))).toEqual([range.from, range.to]);
    });

    it("Should never end a custom period in the future", () => {
        const range = { from: "2026-12-05T13:00:00.000Z", to: "2026-12-30T00:00:00.000Z" };

        expect(resolvePeriod(searchOf("custom", range), NOW, SUNDAY).to).toEqual(NOW);
    });

    it("Should fall back to this month for a custom period that starts in the future", () => {
        const range = { from: "2027-01-01T03:00:00.000Z", to: "2027-01-05T03:00:00.000Z" };

        expect(isoOf(resolvePeriod(searchOf("custom", range), NOW, SUNDAY))).toEqual([
            "2026-12-01T03:00:00.000Z",
            "2026-12-21T18:30:00.000Z",
        ]);
    });
});
