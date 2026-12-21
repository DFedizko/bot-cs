import { describe, expect, it } from "bun:test";
import type { CapitalForecast } from "@/features/dashboard/model/capital-forecast";
import { toForecastStatus } from "@/features/dashboard/model/to-forecast-status";

const FORECAST: CapitalForecast = {
    startingCapitalCents: 105_000,
    monthlyGrowthPpm: 353_449,
    bars: [{ month: "2027-01", capitalCents: 142_112, profitCents: 37_112 }],
    gap: null,
    currency: "COIN",
};
const NO_FORECAST: CapitalForecast = { ...FORECAST, monthlyGrowthPpm: null, bars: [], gap: "unknown_cycle_time" };
const SETTLED = { isPending: false, errorStatus: null, isPlaceholder: false };

describe("toForecastStatus", () => {
    it.each([
        ["balance-unknown", { ...SETTLED, errorStatus: 404, forecast: undefined }],
        ["error", { ...SETTLED, errorStatus: 500, forecast: undefined }],
        ["loading", { ...SETTLED, isPending: true, forecast: undefined }],
        ["loading", { ...SETTLED, isPlaceholder: true, forecast: NO_FORECAST }],
        ["no-forecast", { ...SETTLED, forecast: NO_FORECAST }],
        ["ready", { ...SETTLED, isPlaceholder: true, forecast: FORECAST }],
    ] as const)("Should be %s", (status, state) => {
        expect(toForecastStatus(state)).toBe(status);
    });
});
