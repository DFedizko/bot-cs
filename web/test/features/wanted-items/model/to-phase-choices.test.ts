import { describe, expect, it } from "bun:test";
import { toPhaseChoices } from "@/features/wanted-items/model/to-phase-choices";
import { asiimovWearsBuilder } from "../__builders__/asiimov-wears.builder";
import { dopplerItemBuilder } from "../__builders__/doppler-item.builder";

const RUBY = dopplerItemBuilder("Ruby", "Factory New");
const RUBY_MW = dopplerItemBuilder("Ruby", "Minimal Wear");
const PHASE_ONE = dopplerItemBuilder("Phase 1", "Factory New");

describe("toPhaseChoices", () => {
    it("Should offer each phase that exists once, in order, marking the picked ones", () => {
        expect(toPhaseChoices([RUBY, RUBY_MW, PHASE_ONE], ["Ruby"])).toEqual([
            { phase: "Phase 1", picked: false },
            { phase: "Ruby", picked: true },
        ]);
    });

    it("Should offer no phase for an item without phases", () => {
        expect(toPhaseChoices(asiimovWearsBuilder("Factory New", "Well-Worn"), [])).toEqual([]);
    });
});
