import { describe, expect, it } from "bun:test";
import { toItemKind } from "@/features/wanted-items/model/to-item-kind";

describe("toItemKind", () => {
    it("Should name a skin by its weapon", () => {
        expect(toItemKind({ name: "AWP | Asiimov (Field-Tested)", type: "Skin", weapon: "AWP" })).toBe("AWP");
    });

    it("Should star the weapon of a knife", () => {
        expect(toItemKind({ name: "★ Karambit", type: "Skin", weapon: "Karambit" })).toBe("★ Karambit");
    });

    it("Should name any other item by its type", () => {
        expect(toItemKind({ name: "Kilowatt Case", type: "Case", weapon: null })).toBe("Case");
    });
});
