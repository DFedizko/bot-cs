import { ExpectedCredit } from "@/contexts/trade-records/domain/trade-record/expected-credit";
import { REVERSAL_WINDOW_ENDS_AT, SOLD_AT } from "./__builders__/trade-record-history.builder";

const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;
const MARGIN_MS = 6 * HOUR_MS;
const LONGEST_WINDOW_MS = 8 * DAY_MS;

describe("ExpectedCredit", () => {
    const known = ExpectedCredit.of({ soldAt: SOLD_AT, reversalWindowEndsAt: REVERSAL_WINDOW_ENDS_AT });
    const unknown = ExpectedCredit.of({ soldAt: SOLD_AT, reversalWindowEndsAt: null });

    it("Should not be late while its margin runs", () => {
        expect(known.isLateAt(REVERSAL_WINDOW_ENDS_AT + MARGIN_MS - 1)).toBe(false);
    });

    it("Should be late once its margin ended", () => {
        expect(known.isLateAt(REVERSAL_WINDOW_ENDS_AT + MARGIN_MS)).toBe(true);
    });

    it("Should count how late it is from the end of the window", () => {
        expect(known.lateByAt(REVERSAL_WINDOW_ENDS_AT + DAY_MS)).toBe(DAY_MS);
    });

    it("Should expect a window of eight days after the sale when its end is unknown", () => {
        const latestEnd = SOLD_AT + LONGEST_WINDOW_MS;

        expect([
            unknown.isLateAt(latestEnd + MARGIN_MS - 1),
            unknown.isLateAt(latestEnd + MARGIN_MS),
            unknown.lateByAt(latestEnd + MARGIN_MS),
        ]).toEqual([false, true, MARGIN_MS]);
    });
});
