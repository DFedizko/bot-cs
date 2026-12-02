import { describe, expect, it } from "bun:test";
import { toSingleOutcome } from "@/features/wanted-items/model/to-single-outcome";

const FN = "AWP | Asiimov (Factory New)";

describe("toSingleOutcome", () => {
    it("Should give the outcome of a single item", () => {
        expect(toSingleOutcome([{ name: FN, outcome: "already-wanted" }])).toBe("already-wanted");
    });

    it("Should give none for several items", () => {
        const added = [
            { name: FN, outcome: "failed" as const },
            { name: FN, outcome: "failed" as const },
        ];

        expect(toSingleOutcome(added)).toBeNull();
    });

    it("Should give none before adding", () => {
        expect(toSingleOutcome([])).toBeNull();
    });
});
