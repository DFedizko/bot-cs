import { UserCurrency } from "@/contexts/shared-kernel/domain/user-currency";
import { forecastCapitalResponseSchema } from "@/contexts/trade-records/external/validation/forecast-capital.response-schema";
import {
    CAPITAL_FORECAST_EXAMPLE,
    NO_FORECAST_EXAMPLE,
} from "@/contexts/trade-records/infrastructure/docs/dashboard.example";

describe("forecastCapitalResponseSchema", () => {
    it.each([
        ["a forecast", CAPITAL_FORECAST_EXAMPLE],
        ["no forecast", NO_FORECAST_EXAMPLE],
    ])("Should accept the documented capital forecast with %s", (_, example) => {
        expect(forecastCapitalResponseSchema.safeParse(example).success).toBe(true);
    });

    it("Should reject a gap it doesn't know", () => {
        const parsed = forecastCapitalResponseSchema.safeParse({ ...NO_FORECAST_EXAMPLE, gap: "no_money" });

        expect(parsed.success).toBe(false);
    });

    it("Should keep the currency the amounts are shown in", () => {
        const parsed = forecastCapitalResponseSchema.safeParse({
            ...CAPITAL_FORECAST_EXAMPLE,
            currency: UserCurrency.EUR,
        });

        expect(parsed.data?.currency).toBe(UserCurrency.EUR);
    });
});
