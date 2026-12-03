import { describe, expect, it } from "bun:test";
import { toWearChoices } from "@/features/wanted-items/model/to-wear-choices";
import { asiimovWearsBuilder } from "../__builders__/asiimov-wears.builder";

describe("toWearChoices", () => {
    it("Should offer each wear the skin exists in, marking the picked ones", () => {
        const wears = asiimovWearsBuilder("Field-Tested", "Well-Worn");

        expect(toWearChoices(wears, ["Well-Worn"])).toEqual([
            { wear: "Field-Tested", picked: false },
            { wear: "Well-Worn", picked: true },
        ]);
    });

    it("Should order the wears from the best to the worst", () => {
        const wears = asiimovWearsBuilder("Battle-Scarred", "Factory New", "Field-Tested");

        expect(toWearChoices(wears, []).map(({ wear }) => wear)).toEqual([
            "Factory New",
            "Field-Tested",
            "Battle-Scarred",
        ]);
    });

    it("Should offer no choice for a skin that exists in one wear", () => {
        expect(toWearChoices(asiimovWearsBuilder("Field-Tested"), ["Field-Tested"])).toEqual([]);
    });

    it("Should offer no choice while the wears are unknown", () => {
        expect(toWearChoices([], ["Field-Tested"])).toEqual([]);
    });
});
