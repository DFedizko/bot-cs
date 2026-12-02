import { describe, expect, it } from "bun:test";
import { createMockCatalog } from "@/shared/adapters/mock-bot-api/create-mock-catalog";
import { createMockWantedItems } from "@/shared/adapters/mock-bot-api/create-mock-wanted-items";

const SEVERAL_PAGES = 100;

const findItem = (name: string) => createMockCatalog().find(({ marketHashName }) => marketHashName === name);

describe("createMockCatalog", () => {
    it("Should hold every catalogued wanted item", () => {
        const names = new Set(createMockCatalog().map(({ marketHashName }) => marketHashName));
        const wanted = createMockWantedItems().filter(({ catalog }) => catalog !== null);

        expect(wanted.every(({ name }) => names.has(name))).toBe(true);
    });

    it("Should file each item under its category", () => {
        expect(findItem("AWP | Asiimov (Field-Tested)")?.category).toBe("Sniper Rifles");
    });

    it("Should hold items nobody wants yet, without wear", () => {
        expect(findItem("★ Karambit")).toMatchObject({ skin: null, wear: null, category: "Knives" });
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
