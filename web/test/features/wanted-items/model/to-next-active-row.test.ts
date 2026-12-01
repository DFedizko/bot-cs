import { describe, expect, it } from "bun:test";
import { toNextActiveRow } from "@/features/wanted-items/model/to-next-active-row";

const TOTAL = 60;

describe("toNextActiveRow", () => {
    it.each([
        ["ArrowDown", 24, 25],
        ["ArrowDown", 59, 59],
        ["ArrowUp", 25, 24],
        ["ArrowUp", 0, 0],
        ["Home", 42, 0],
        ["End", 3, 59],
    ])("Should move %s from row %i to row %i", (key, active, next) => {
        expect(toNextActiveRow(key, active, TOTAL)).toBe(next);
    });

    it("Should leave other keys to the input", () => {
        expect(toNextActiveRow("a", 3, TOTAL)).toBeUndefined();
    });

    it("Should not move without results", () => {
        expect(toNextActiveRow("ArrowDown", 0, 0)).toBeUndefined();
    });
});
