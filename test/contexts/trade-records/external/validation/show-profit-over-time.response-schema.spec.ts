import { profitOverTimeResponseSchema } from "@/contexts/trade-records/external/validation/show-profit-over-time.response-schema";
import { PROFIT_OVER_TIME_EXAMPLE } from "@/contexts/trade-records/infrastructure/docs/dashboard.example";

describe("profitOverTimeResponseSchema", () => {
    it("Should accept the documented profit over time", () => {
        expect(profitOverTimeResponseSchema.safeParse(PROFIT_OVER_TIME_EXAMPLE).success).toBe(true);
    });

    it("Should reject a bucket size it doesn't know", () => {
        const parsed = profitOverTimeResponseSchema.safeParse({ ...PROFIT_OVER_TIME_EXAMPLE, bucketSize: "week" });

        expect(parsed.success).toBe(false);
    });
});
