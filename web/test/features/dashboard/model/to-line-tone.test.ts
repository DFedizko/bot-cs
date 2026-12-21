import { describe, expect, it } from "bun:test";
import { toLineTone } from "@/features/dashboard/model/to-line-tone";

describe("toLineTone", () => {
    it.each([
        [[0, 0, 0], "positive"],
        [[0, 0, 1250], "positive"],
        [[-300, 0], "negative"],
        [[-300, -300], "negative"],
        [[0, 1250, -300], null],
    ] as const)("Should colour the line of %p as %s", (values, tone) => {
        expect(toLineTone(values)).toBe(tone);
    });
});
