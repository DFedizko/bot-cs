import { describe, expect, it } from "bun:test";
import { toOwnWears } from "@/features/wanted-items/model/to-own-wears";
import { catalogItemBuilder } from "../__builders__/catalog-item.builder";

describe("toOwnWears", () => {
    it("Should select the picked item's own wear", () => {
        expect(toOwnWears(catalogItemBuilder({ wear: "Minimal Wear" }))).toEqual(["Minimal Wear"]);
    });

    it("Should select no wear for an item without wear", () => {
        expect(toOwnWears(catalogItemBuilder({ wear: null }))).toEqual([]);
    });
});
