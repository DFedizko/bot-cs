import { EarliestCredit } from "@/contexts/trade-records/domain/trade-record/earliest-credit";
import { REVERSAL_WINDOW_ENDS_AT, SOLD_AT } from "./__builders__/trade-record-history.builder";

const HOUR_MS = 3_600_000;
const SHORTEST_WINDOW_MS = 7 * 24 * HOUR_MS;

describe("EarliestCredit", () => {
    it("Should allow a credit from an hour before the window's end, as CSGOEmpire may pay a little early", () => {
        const earliest = EarliestCredit.of({ soldAt: SOLD_AT, reversalWindowEndsAt: REVERSAL_WINDOW_ENDS_AT });

        const allowed = [REVERSAL_WINDOW_ENDS_AT - HOUR_MS - 1, REVERSAL_WINDOW_ENDS_AT - HOUR_MS];

        expect(allowed.map((at) => earliest.allows(at))).toEqual([false, true]);
    });

    it("Should count the shortest window from the sale when its end is unknown", () => {
        const earliest = EarliestCredit.of({ soldAt: SOLD_AT, reversalWindowEndsAt: null });
        const shortestEnd = SOLD_AT + SHORTEST_WINDOW_MS;

        const allowed = [SOLD_AT, shortestEnd - HOUR_MS - 1, shortestEnd - HOUR_MS];

        expect(allowed.map((at) => earliest.allows(at))).toEqual([false, false, true]);
    });

    it("Should allow no moment when neither the sale nor the window is known", () => {
        const earliest = EarliestCredit.of({ soldAt: null, reversalWindowEndsAt: null });

        expect(earliest.allows(Number.MAX_SAFE_INTEGER)).toBe(false);
    });
});
