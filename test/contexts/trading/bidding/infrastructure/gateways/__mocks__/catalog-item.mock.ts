import type { CatalogItemDto } from "@/contexts/catalog";
import { Rarity } from "@/contexts/shared-kernel/domain/rarity";
import { WearName } from "@/contexts/shared-kernel/domain/wear-name";
import { ItemType } from "@/contexts/shared-kernel/domain/item-type";
import { CS2StickerRarity } from "@/contexts/shared-kernel/domain/sticker-rarity";

export const ASIIMOV = "AWP | Asiimov (Field-Tested)";
export const KARAMBIT = "★ Karambit";
export const CROWN = "Sticker | Crown (Foil)";
export const ASIIMOV_IMAGE = "https://community.akamai.steamstatic.com/economy/image/asiimov";
export const KARAMBIT_IMAGE = "https://community.akamai.steamstatic.com/economy/image/karambit";
export const CROWN_IMAGE = "https://community.akamai.steamstatic.com/economy/image/crown";

export const asiimovItem = (overrides: Partial<CatalogItemDto> = {}): CatalogItemDto => ({
    type: ItemType.SKIN,
    marketHashName: ASIIMOV,
    name: ASIIMOV,
    rarity: Rarity.COVERT,
    imageUrl: ASIIMOV_IMAGE,
    weapon: "AWP",
    skin: "Asiimov",
    wear: WearName.FIELD_TESTED,
    stattrak: false,
    souvenir: false,
    phase: null,
    ...overrides,
});

export const vanillaKarambitItem = (): CatalogItemDto => ({
    type: ItemType.SKIN,
    marketHashName: KARAMBIT,
    name: KARAMBIT,
    rarity: Rarity.COVERT,
    imageUrl: KARAMBIT_IMAGE,
    weapon: "Karambit",
    skin: null,
    wear: null,
    stattrak: false,
    souvenir: false,
    phase: null,
});

export const crownStickerItem = (): CatalogItemDto => ({
    type: ItemType.STICKER,
    marketHashName: CROWN,
    name: CROWN,
    rarity: CS2StickerRarity.EXOTIC,
    imageUrl: CROWN_IMAGE,
    weapon: null,
    skin: null,
    wear: null,
    stattrak: null,
    souvenir: null,
    phase: null,
});
