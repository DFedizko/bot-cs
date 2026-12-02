import { describe, expect, it } from "bun:test";
import { toSettledNames } from "@/features/wanted-items/model/to-settled-names";

const FN = "AWP | Asiimov (Factory New)";
const FT = "AWP | Asiimov (Field-Tested)";
const WW = "AWP | Asiimov (Well-Worn)";
const MW = "AWP | Asiimov (Minimal Wear)";

describe("toSettledNames", () => {
    it("Should settle the names added, already wanted or added without pausing", () => {
        const added = [
            { name: FN, outcome: "already-wanted" as const },
            { name: FT, outcome: "added" as const },
            { name: WW, outcome: "failed" as const },
            { name: MW, outcome: "not-paused" as const },
        ];

        expect(toSettledNames(added)).toEqual([FN, FT, MW]);
    });
});
