import { describe, expect, it } from "bun:test";
import { toValueTone } from "@/features/trades/model/to-value-tone";

describe("toValueTone", () => {
    it.each([
        [1300, "positive"],
        [-150, "negative"],
        [0, null],
        [null, null],
    ] as const)("Should give %p the tone %p", (value, tone) => {
        expect(toValueTone(value)).toBe(tone);
    });
});
