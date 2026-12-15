import { CsgTime } from "@/contexts/trading/deposit/infrastructure/csg-time";

const REPORTED = "2026-12-02 14:41:01";
const REPORTED_MS = Date.parse("2026-12-02T14:41:01.000Z");
const UNREADABLE = "not a time";

describe("CsgTime", () => {
    it("Should read CSGOEmpire's date and time as UTC milliseconds", () => {
        expect(CsgTime.millisecondsOf(REPORTED)).toBe(REPORTED_MS);
    });

    it("Should read no time from text that isn't one", () => {
        expect(CsgTime.millisecondsOf(UNREADABLE)).toBeUndefined();
    });
});
