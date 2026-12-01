import { describe, expect, it } from "bun:test";
import { toWearChoices } from "@/features/wanted-items/model/to-wear-choices";
import type { WantedItemCatalog } from "@/features/wanted-items/model/wanted-item";
import { wantedItemBuilder } from "../__builders__/wanted-item.builder";

const CATALOG: WantedItemCatalog = {
    imageUrl: "https://community.akamai.steamstatic.com/economy/image/asiimov",
    rarity: "Covert",
    weapon: "AWP",
    skin: "Asiimov",
    wear: "Field-Tested",
    stattrak: false,
    souvenir: false,
};
const WEAR = { type: "IsWear", value: "Field-Tested" };

describe("toWearChoices", () => {
    it("Should offer the item's own wear once", () => {
        expect(toWearChoices(wantedItemBuilder({ catalog: CATALOG, criteria: [WEAR] }))).toEqual(["Field-Tested"]);
    });

    it("Should offer the wear asked for when the catalog doesn't know the item", () => {
        expect(toWearChoices(wantedItemBuilder({ catalog: null, criteria: [WEAR] }))).toEqual(["Field-Tested"]);
    });

    it("Should offer no wear for an item without one", () => {
        expect(toWearChoices(wantedItemBuilder({ catalog: { ...CATALOG, wear: null }, criteria: [] }))).toEqual([]);
    });
});
