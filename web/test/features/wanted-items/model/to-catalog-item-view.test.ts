import { describe, expect, it } from "bun:test";
import { toCatalogItemView } from "@/features/wanted-items/model/to-catalog-item-view";
import { dopplerItemBuilder } from "../__builders__/doppler-item.builder";
import { catalogItemBuilder, stickerItemBuilder } from "../__builders__/catalog-item.builder";

describe("toCatalogItemView", () => {
    it("Should name the item without its wear", () => {
        const item = catalogItemBuilder({ marketHashName: "StatTrak™ AWP | Asiimov (Field-Tested)", stattrak: true });

        expect(toCatalogItemView(item)).toMatchObject({ title: "StatTrak™ AWP | Asiimov", tone: "covert" });
    });

    it("Should name a Doppler without its wear and phase, and give its phase", () => {
        expect(toCatalogItemView(dopplerItemBuilder("Black Pearl", "Factory New"))).toMatchObject({
            title: "★ Karambit | Doppler",
            wear: "Factory New",
            phase: "Black Pearl",
        });
    });

    it("Should name a vanilla knife by itself", () => {
        const item = catalogItemBuilder({ marketHashName: "★ Karambit", weapon: "Karambit", skin: null, wear: null });

        expect(toCatalogItemView(item).title).toBe("★ Karambit");
    });

    it("Should describe a skin by its rarity and weapon", () => {
        expect(toCatalogItemView(catalogItemBuilder()).caption).toBe("Covert · AWP");
    });

    it("Should describe an item that is not a skin by its rarity and type, without tags", () => {
        expect(toCatalogItemView(stickerItemBuilder())).toMatchObject({
            title: "Sticker | Crown (Foil)",
            caption: "Exotic · Sticker",
            tone: "classified",
            wear: null,
            stattrak: false,
            souvenir: false,
        });
    });

    it("Should give no rarity colour to an item without rarity", () => {
        const key = stickerItemBuilder({ type: "Key", marketHashName: "CS:GO Case Key", rarity: null });

        expect(toCatalogItemView(key)).toMatchObject({ caption: "Key", tone: null });
    });
});
