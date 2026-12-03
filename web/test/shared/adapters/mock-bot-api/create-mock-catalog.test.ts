import { describe, expect, it } from "bun:test";
import { createMockCatalog } from "@/shared/adapters/mock-bot-api/create-mock-catalog";
import { createMockWantedItems } from "@/shared/adapters/mock-bot-api/create-mock-wanted-items";

const SEVERAL_PAGES = 100;
const EVERY_TYPE = [
    "Skin",
    "Sticker",
    "Sticker Slab",
    "Graffiti",
    "Souvenir Charm",
    "Case",
    "Music Kit",
    "Patch",
    "Collectible",
    "Charm",
    "Agent",
    "Key",
];

const findItem = (name: string) => createMockCatalog().find(({ marketHashName }) => marketHashName === name);

describe("createMockCatalog", () => {
    it("Should hold every catalogued wanted item", () => {
        const names = new Set(createMockCatalog().map(({ marketHashName }) => marketHashName));
        const wanted = createMockWantedItems().filter(({ catalog }) => catalog !== null);

        expect(wanted.every(({ name }) => names.has(name))).toBe(true);
    });

    it("Should give a skin its type and the name CS2 displays", () => {
        expect(findItem("AWP | Asiimov (Field-Tested)")).toMatchObject({
            type: "Skin",
            name: "AWP | Asiimov (Field-Tested)",
        });
    });

    it("Should hold items nobody wants yet, without wear", () => {
        expect(findItem("★ Karambit")).toMatchObject({ type: "Skin", skin: null, wear: null });
    });

    it("Should hold items of every type", () => {
        const types = new Set<string>(createMockCatalog().map(({ type }) => type));

        expect([...types].sort()).toEqual([...EVERY_TYPE].sort());
    });

    it("Should hold items that are not skins without the fields only skins have", () => {
        expect(findItem("Sticker | Crown (Foil)")).toMatchObject({
            type: "Sticker",
            rarity: "Exotic",
            weapon: null,
            skin: null,
            wear: null,
            stattrak: null,
            souvenir: null,
        });
    });

    it("Should hold items without rarity, such as a key", () => {
        expect(findItem("CS:GO Case Key")).toMatchObject({ type: "Key", rarity: null });
    });

    it("Should hold a knife that exists only in Factory New and Minimal Wear", () => {
        const fades = createMockCatalog().filter(
            ({ weapon, skin, stattrak }) => weapon === "Karambit" && skin === "Fade" && !stattrak,
        );

        expect(fades.map(({ marketHashName }) => marketHashName)).toEqual([
            "★ Karambit | Fade (Factory New)",
            "★ Karambit | Fade (Minimal Wear)",
        ]);
    });

    it("Should hold a StatTrak™ version with fewer wears than its normal one", () => {
        const fades = createMockCatalog().filter(
            ({ weapon, skin, stattrak }) => weapon === "Karambit" && skin === "Fade" && stattrak,
        );

        expect(fades.map(({ marketHashName }) => marketHashName)).toEqual([
            "★ StatTrak™ Karambit | Fade (Factory New)",
        ]);
    });

    it("Should hold enough items of one weapon to scroll through several pages", () => {
        const awps = createMockCatalog().filter(({ weapon }) => weapon === "AWP");

        expect(awps.length).toBeGreaterThan(SEVERAL_PAGES);
    });
});
