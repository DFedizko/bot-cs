import type { paths } from "@/shared/api/bot-api";

export type CapitalForecastBody =
    paths["/accounts/{accountId}/trade-records/capital-forecast"]["get"]["responses"][200]["content"]["application/json"];

export const capitalForecastBodyMock = (overrides: Partial<CapitalForecastBody> = {}) =>
    ({
        freeBalanceCents: 100_000,
        openTradesCostCents: 5_000,
        startingCapitalCents: 105_000,
        dailyReturnPpm: 10_000,
        monthlyGrowthPpm: 353_449,
        bars: [
            { month: "2027-01", monthsAhead: 1, capitalCents: 142_112, profitCents: 37_112 },
            { month: "2027-02", monthsAhead: 2, capitalCents: 192_341, profitCents: 87_341 },
        ],
        gap: null,
        ...overrides,
    }) satisfies CapitalForecastBody;
