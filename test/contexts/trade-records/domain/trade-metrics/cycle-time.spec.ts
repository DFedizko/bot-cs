import { CycleTime } from "@/contexts/trade-records/domain/trade-metrics/cycle-time";
import { NegativeDurationError } from "@/contexts/trade-records/domain/trade-metrics/errors/negative-duration.error";

const BOUGHT_AT = Date.parse("2026-12-01T00:00:00.000Z");
const DAY_MS = 86_400_000;

describe("CycleTime", () => {
    it("Should be the time from bought to credited", () => {
        expect(CycleTime.between(BOUGHT_AT, BOUGHT_AT + DAY_MS).toMilliseconds()).toBe(DAY_MS);
    });

    it("Should give itself in days", () => {
        expect(CycleTime.between(BOUGHT_AT, BOUGHT_AT + DAY_MS * 1.5).toDays()).toBe(1.5);
    });

    it("Should refuse a credit before the purchase", () => {
        expect(() => CycleTime.between(BOUGHT_AT, BOUGHT_AT - 1)).toThrow(NegativeDurationError);
    });
});
