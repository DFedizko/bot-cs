import { describe, expect, it } from "bun:test";
import { createMockCatalog } from "@/shared/adapters/mock-bot-api/create-mock-catalog";
import { listMockCatalogWears } from "@/shared/adapters/mock-bot-api/list-mock-catalog-wears";

const wearNamesOf = (marketHashName: string) =>
    listMockCatalogWears(createMockCatalog(), marketHashName).items.map((item) => item.marketHashName);

describe("listMockCatalogWears", () => {
    it("Should list every wear of the item's skin, from Factory New to Battle-Scarred", () => {
        expect(wearNamesOf("AWP | Asiimov (Field-Tested)")).toEqual([
            "AWP | Asiimov (Factory New)",
            "AWP | Asiimov (Minimal Wear)",
            "AWP | Asiimov (Field-Tested)",
            "AWP | Asiimov (Well-Worn)",
            "AWP | Asiimov (Battle-Scarred)",
        ]);
    });

    it("Should list only the wears of the same StatTrak™ version", () => {
        expect(wearNamesOf("★ StatTrak™ Karambit | Doppler (Well-Worn)").at(0)).toBe(
            "★ StatTrak™ Karambit | Doppler (Factory New)",
        );
    });

    it("Should list only the wears a skin exists in", () => {
        expect(wearNamesOf("★ Karambit | Fade (Minimal Wear)")).toEqual([
            "★ Karambit | Fade (Factory New)",
            "★ Karambit | Fade (Minimal Wear)",
        ]);
    });

    it("Should list the StatTrak™ wears apart from the normal ones", () => {
        expect(wearNamesOf("★ StatTrak™ Karambit | Fade (Factory New)")).toEqual([
            "★ StatTrak™ Karambit | Fade (Factory New)",
        ]);
    });

    it("Should list no wear for an item without wear", () => {
        expect(wearNamesOf("★ Karambit")).toEqual([]);
    });

    it("Should list no wear for a name the catalog doesn't know", () => {
        expect(wearNamesOf("Not A Real Item")).toEqual([]);
    });
});
