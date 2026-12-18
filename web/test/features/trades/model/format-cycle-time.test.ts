import { describe, expect, it } from "bun:test";
import { formatCycleTime } from "@/features/trades/model/format-cycle-time";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

describe("formatCycleTime", () => {
    it.each([
        [9 * DAY + 4 * HOUR, "9d 4h"],
        [12 * DAY, "12d"],
        [5 * HOUR + 12 * MINUTE, "5h 12m"],
        [3 * HOUR, "3h"],
        [42 * MINUTE, "42m"],
        [20_000, "0m"],
    ])("Should show %d ms as %s", (cycleTimeMs, text) => {
        expect(formatCycleTime(cycleTimeMs)).toBe(text);
    });
});
