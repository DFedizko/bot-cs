import { readBiddingPauseResponseSchema } from "@/contexts/trading/bidding/external/validation/read-bidding-pause.response-schema";
import { BIDDING_PAUSED, BIDDING_RUNNING } from "@/contexts/trading/bidding/infrastructure/docs/bidding-pause.example";

describe("readBiddingPauseResponseSchema", () => {
    it.each([BIDDING_PAUSED, BIDDING_RUNNING])("Should accept the documented example %j", (example) => {
        const parsed = readBiddingPauseResponseSchema.safeParse(example);

        expect(parsed.success).toBe(true);
    });
});
