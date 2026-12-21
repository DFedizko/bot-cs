import { describe, expect, it } from "bun:test";
import { isFlatLine } from "@/features/dashboard/model/is-flat-line";

describe("isFlatLine", () => {
    it.each([
        [[0, 0, 0], true],
        [[1250], true],
        [[0, 1250, -300], false],
    ] as const)("Should tell whether %p draws a flat line", (values, flat) => {
        expect(isFlatLine(values)).toBe(flat);
    });
});
