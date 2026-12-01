import { describe, expect, it } from "bun:test";
import { includeActiveRow } from "@/features/wanted-items/model/include-active-row";

describe("includeActiveRow", () => {
    it("Should keep the rendered rows when they hold the active one", () => {
        expect(includeActiveRow([4, 5, 6], 5)).toEqual([4, 5, 6]);
    });

    it("Should add an active row above the rendered ones, in order", () => {
        expect(includeActiveRow([40, 41, 42], 2)).toEqual([2, 40, 41, 42]);
    });

    it("Should add an active row below the rendered ones, in order", () => {
        expect(includeActiveRow([4, 5, 6], 90)).toEqual([4, 5, 6, 90]);
    });
});
