import { describe, expect, it } from "bun:test";
import { keepPickedPhases } from "@/features/wanted-items/model/keep-picked-phases";
import { asiimovWearsBuilder } from "../__builders__/asiimov-wears.builder";
import { dopplerItemBuilder } from "../__builders__/doppler-item.builder";

const RUBY = dopplerItemBuilder("Ruby", "Factory New");
const RUBY_MW = dopplerItemBuilder("Ruby", "Minimal Wear");
const SAPPHIRE = dopplerItemBuilder("Sapphire", "Factory New");
const VERSIONS = [RUBY, RUBY_MW, SAPPHIRE];

describe("keepPickedPhases", () => {
    it("Should keep only the versions of the picked phases", () => {
        expect(keepPickedPhases(SAPPHIRE, VERSIONS, ["Ruby"])).toEqual([RUBY, RUBY_MW]);
    });

    it("Should keep the picked item's phase when no phase is selected", () => {
        expect(keepPickedPhases(SAPPHIRE, VERSIONS, [])).toEqual([SAPPHIRE]);
    });

    it("Should keep every version of an item without phases", () => {
        const wears = asiimovWearsBuilder("Factory New", "Well-Worn");

        expect(keepPickedPhases(wears[0], wears, [])).toEqual(wears);
    });
});
