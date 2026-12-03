import { describe, expect, it } from "bun:test";
import { toSingleOutcome } from "@/features/wanted-items/model/to-single-outcome";

const FN = "AWP | Asiimov (Factory New)";
const FT = "AWP | Asiimov (Field-Tested)";

describe("toSingleOutcome", () => {
    it("Should give the outcome when only the picked item was added", () => {
        expect(toSingleOutcome([{ name: FN, outcome: "already-wanted" }], FN)).toBe("already-wanted");
    });

    it("Should give none when the one item added is another wear", () => {
        expect(toSingleOutcome([{ name: FT, outcome: "already-wanted" }], FN)).toBeNull();
    });

    it("Should give none for several items", () => {
        const added = [
            { name: FN, outcome: "failed" as const },
            { name: FT, outcome: "failed" as const },
        ];

        expect(toSingleOutcome(added, FN)).toBeNull();
    });

    it("Should give none before adding", () => {
        expect(toSingleOutcome([], FN)).toBeNull();
    });
});
