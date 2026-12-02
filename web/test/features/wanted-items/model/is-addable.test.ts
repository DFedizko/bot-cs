import { describe, expect, it } from "bun:test";
import { isAddable } from "@/features/wanted-items/model/is-addable";

const FN = "AWP | Asiimov (Factory New)";
const FT = "AWP | Asiimov (Field-Tested)";

describe("isAddable", () => {
    it("Should add names never tried", () => {
        expect(isAddable([FN], [])).toBe(true);
    });

    it("Should add again a name the bot failed to add", () => {
        expect(isAddable([FN], [{ name: FN, outcome: "failed" }])).toBe(true);
    });

    it("Should refuse when every name is already in the list", () => {
        const added = [
            { name: FN, outcome: "already-wanted" as const },
            { name: FT, outcome: "not-paused" as const },
        ];

        expect(isAddable([FN, FT], added)).toBe(false);
    });

    it("Should add when one of the names is new", () => {
        expect(isAddable([FN, FT], [{ name: FN, outcome: "added" }])).toBe(true);
    });
});
