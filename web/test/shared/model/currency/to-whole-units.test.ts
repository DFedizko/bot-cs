import { describe, expect, it } from "bun:test";
import { toWholeUnits } from "@/shared/model/currency/to-whole-units";

describe("toWholeUnits", () => {
    it("Should turn minor units into a whole amount", () => {
        expect(toWholeUnits(19400)).toBe(194);
    });

    it("Should round a part unit up", () => {
        expect(toWholeUnits(8710)).toBe(88);
    });

    it("Should keep a tiny amount above zero", () => {
        expect(toWholeUnits(49)).toBe(1);
    });
});
