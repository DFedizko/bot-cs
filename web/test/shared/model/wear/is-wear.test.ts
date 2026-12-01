import { describe, expect, it } from "bun:test";
import { isWear } from "@/shared/model/wear/is-wear";

describe("isWear", () => {
    it("Should know a wear", () => {
        expect(isWear("Field-Tested")).toBe(true);
    });

    it("Should refuse what isn't a wear", () => {
        expect(isWear("Holo")).toBe(false);
    });

    it("Should refuse no wear", () => {
        expect(isWear(null)).toBe(false);
    });
});
