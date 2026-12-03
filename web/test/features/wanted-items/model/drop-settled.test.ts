import { describe, expect, it } from "bun:test";
import { dropSettled } from "@/features/wanted-items/model/drop-settled";

const FN = "AWP | Asiimov (Factory New)";
const FT = "AWP | Asiimov (Field-Tested)";

describe("dropSettled", () => {
    it("Should keep the names not settled yet", () => {
        expect(dropSettled([FN, FT], [FN])).toEqual([FT]);
    });

    it("Should keep nothing when every name is settled", () => {
        expect(dropSettled([FN, FT], [FT, FN])).toEqual([]);
    });
});
