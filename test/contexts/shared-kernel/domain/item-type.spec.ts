import { ItemType } from "@/contexts/shared-kernel/domain/item-type";

const OFFICIAL_NAMES = [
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

describe("ItemType", () => {
    it("Should name every tradable item type as CS2 displays it", () => {
        const names: string[] = Object.values(ItemType);

        expect(names).toEqual(OFFICIAL_NAMES);
    });
});
