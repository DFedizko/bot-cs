import type { CatalogItem } from "@/features/wanted-items/model/catalog-item";

const BASE_ITEM: CatalogItem = {
    type: "Skin",
    marketHashName: "AWP | Asiimov (Field-Tested)",
    name: "AWP | Asiimov (Field-Tested)",
    rarity: "Covert",
    imageUrl: "https://x.test/awp.png",
    weapon: "AWP",
    skin: "Asiimov",
    wear: "Field-Tested",
    stattrak: false,
    souvenir: false,
    phase: null,
};

const STICKER: CatalogItem = {
    type: "Sticker",
    marketHashName: "Sticker | Crown (Foil)",
    name: "Sticker | Crown (Foil)",
    rarity: "Exotic",
    imageUrl: "https://x.test/crown.png",
    weapon: null,
    skin: null,
    wear: null,
    stattrak: null,
    souvenir: null,
    phase: null,
};

export const catalogItemBuilder = (overrides: Partial<CatalogItem> = {}): CatalogItem => ({
    ...BASE_ITEM,
    ...overrides,
});

export const stickerItemBuilder = (overrides: Partial<CatalogItem> = {}): CatalogItem => ({
    ...STICKER,
    ...overrides,
});
