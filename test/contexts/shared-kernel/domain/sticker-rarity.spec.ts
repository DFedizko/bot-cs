import { CS2StickerRarity } from "@/contexts/shared-kernel/domain/sticker-rarity";

const OFFICIAL_NAMES = ["Base Grade", "High Grade", "Remarkable", "Exotic", "Extraordinary", "Contraband"];

describe("CS2StickerRarity", () => {
    it("Should name every rarity of stickers, patches, charms and other items as CS2 displays it, lowest first", () => {
        const names: string[] = Object.values(CS2StickerRarity);

        expect(names).toEqual(OFFICIAL_NAMES);
    });
});
