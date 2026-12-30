import { describe, expect, it } from "bun:test";
import { formatTimeLeft } from "@/features/trades/model/format-time-left";

const SECOND = 1_000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

describe("formatTimeLeft", () => {
    it.each([
        [2 * DAY + 4 * HOUR + 59 * MINUTE, "2d 4h left"],
        [3 * DAY, "3d left"],
        [3 * HOUR + 12 * MINUTE + 59 * SECOND, "3h 12m left"],
        [HOUR, "1h left"],
        [12 * MINUTE, "12m left"],
        [MINUTE, "1m left"],
        [MINUTE - 1, "<1m left"],
        [1, "<1m left"],
    ])("Should show %p ms as %p", (leftMs, shown) => {
        expect(formatTimeLeft(leftMs)).toBe(shown);
    });
});
