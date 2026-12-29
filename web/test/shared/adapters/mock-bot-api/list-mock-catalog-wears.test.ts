import { describe, expect, it } from "bun:test";
import { createMockCatalog } from "@/shared/adapters/mock-bot-api/create-mock-catalog";
import { DOPPLER_PHASES } from "@/shared/model/doppler-phase/doppler-phases";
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
        expect(wearNamesOf("StatTrak™ AWP | Asiimov (Well-Worn)").at(0)).toBe("StatTrak™ AWP | Asiimov (Factory New)");
    });

    it("Should list only the wears of the same phase", () => {
        expect(wearNamesOf("★ Karambit | Doppler (Minimal Wear) - Ruby")).toEqual([
            "★ Karambit | Doppler (Factory New) - Ruby",
            "★ Karambit | Doppler (Minimal Wear) - Ruby",
        ]);
    });

    it("Should list every phase of the same version in every wear", () => {
        const { phases } = listMockCatalogWears(
            createMockCatalog(),
            "★ StatTrak™ Karambit | Doppler (Factory New) - Ruby",
        );

        expect(phases.map(({ phase, wear }) => `${phase} ${wear}`)).toEqual(
            DOPPLER_PHASES.filter((phase) => phase !== "Emerald").flatMap((phase) => [
                `${phase} Factory New`,
                `${phase} Minimal Wear`,
            ]),
        );
        expect(phases.every(({ stattrak }) => stattrak)).toBe(true);
    });

    it("Should list no phase for a finish without phases", () => {
        expect(listMockCatalogWears(createMockCatalog(), "★ Karambit | Fade (Minimal Wear)").phases).toEqual([]);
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
