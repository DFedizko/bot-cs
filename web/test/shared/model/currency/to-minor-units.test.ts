import { describe, expect, it } from "bun:test";
import { toMinorUnits } from "@/shared/model/currency/to-minor-units";

describe("toMinorUnits", () => {
    it("Should turn a whole amount into its minor units", () => {
        expect(toMinorUnits(10)).toBe(1000);
    });
});
