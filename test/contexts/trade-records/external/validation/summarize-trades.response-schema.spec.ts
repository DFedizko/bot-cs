import { UserCurrency } from "@/contexts/shared-kernel/domain/user-currency";
import { summarizeTradesResponseSchema } from "@/contexts/trade-records/external/validation/summarize-trades.response-schema";
import { TRADES_SUMMARY_EXAMPLE } from "@/contexts/trade-records/infrastructure/docs/dashboard.example";

describe("summarizeTradesResponseSchema", () => {
    it("Should accept the documented summary", () => {
        expect(summarizeTradesResponseSchema.safeParse(TRADES_SUMMARY_EXAMPLE).success).toBe(true);
    });

    it("Should reject a profit that is not in whole coin cents", () => {
        const parsed = summarizeTradesResponseSchema.safeParse({ ...TRADES_SUMMARY_EXAMPLE, totalProfitCents: 1.5 });

        expect(parsed.success).toBe(false);
    });

    it("Should keep the currency the amounts are shown in", () => {
        const parsed = summarizeTradesResponseSchema.safeParse({
            ...TRADES_SUMMARY_EXAMPLE,
            currency: UserCurrency.EUR,
        });

        expect(parsed.data?.currency).toBe(UserCurrency.EUR);
    });
});
