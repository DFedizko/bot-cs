import { describe, expect, it } from "bun:test";
import type { DashboardSearch } from "@/features/dashboard/model/dashboard-search";
import { validateDashboardSearch } from "@/features/dashboard/model/validate-dashboard-search";

const FROM = "2026-12-05T13:00:00.000Z";
const TO = "2026-12-10T21:45:00.000Z";
const DEFAULT_SEARCH: DashboardSearch = { period: "this-month", months: 12 };

describe("validateDashboardSearch", () => {
    it("Should default to this month and 12 months of forecast", () => {
        expect(validateDashboardSearch({})).toEqual(DEFAULT_SEARCH);
    });

    it("Should keep a preset and a number of months it offers", () => {
        expect(validateDashboardSearch({ period: "this-year", months: "6" })).toEqual({
            period: "this-year",
            months: 6,
        });
    });

    it.each([
        ["an unknown period", { period: "forever" }],
        ["an unknown number of months", { months: 5 }],
        ["a custom period without dates", { period: "custom" }],
        ["a custom period with a date that is no instant", { period: "custom", from: "yesterday", to: TO }],
        ["a custom period that starts after it ends", { period: "custom", from: TO, to: FROM }],
    ])("Should fall back to the defaults for %s", (_, search) => {
        expect(validateDashboardSearch(search)).toEqual(DEFAULT_SEARCH);
    });

    it("Should keep a custom period with its dates", () => {
        expect(validateDashboardSearch({ period: "custom", from: FROM, to: TO })).toEqual({
            period: "custom",
            from: FROM,
            to: TO,
            months: 12,
        });
    });

    it("Should drop the dates of a preset", () => {
        expect(validateDashboardSearch({ period: "today", from: FROM, to: TO })).toEqual({
            period: "today",
            months: 12,
        });
    });
});
