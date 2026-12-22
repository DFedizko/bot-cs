import { describe, expect, it } from "bun:test";
import { findZeroOffset } from "@/features/dashboard/model/find-zero-offset";

describe("findZeroOffset", () => {
    it.each([
        ["only gains", [1, 4], 1],
        ["only losses", [-1, -4], 0],
        ["gains and losses", [3, -1], 0.75],
        ["no profit at all", [0, 0], 1],
    ])("Should place zero on the chart's height with %s", (_, values, offset) => {
        expect(findZeroOffset(values)).toBe(offset);
    });
});
