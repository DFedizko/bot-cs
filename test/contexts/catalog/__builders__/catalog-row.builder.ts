import type { DopplerPhase } from "@/contexts/shared-kernel/domain/doppler-phase";
import { PhasedItemName } from "@/contexts/shared-kernel/domain/phased-item-name";
import { Rarity } from "@/contexts/shared-kernel/domain/rarity";
import { WearName } from "@/contexts/shared-kernel/domain/wear-name";
import { ItemType } from "@/contexts/shared-kernel/domain/item-type";
import { CS2StickerRarity } from "@/contexts/shared-kernel/domain/sticker-rarity";
import type { CatalogRow } from "@/contexts/catalog/infrastructure/sources/catalog.source";

export const ASIIMOV_IMAGE_URL = "https://community.akamai.steamstatic.com/economy/image/asiimov";
export const CROWN_IMAGE_URL = "https://community.akamai.steamstatic.com/economy/image/crown";

export const catalogRow = (overrides: Partial<CatalogRow> = {}): CatalogRow => ({
    type: ItemType.SKIN,
    marketHashName: "AWP | Asiimov (Field-Tested)",
    name: "AWP | Asiimov (Field-Tested)",
    rarity: Rarity.COVERT,
    imageUrl: ASIIMOV_IMAGE_URL,
    weapon: "AWP",
    skin: "Asiimov",
    wear: WearName.FIELD_TESTED,
    stattrak: false,
    souvenir: false,
    phase: null,
    ...overrides,
});

export const itemRow = (overrides: Partial<CatalogRow> = {}): CatalogRow => ({
    type: ItemType.STICKER,
    marketHashName: "Sticker | Crown (Foil)",
    name: "Sticker | Crown (Foil)",
    rarity: CS2StickerRarity.EXOTIC,
    imageUrl: CROWN_IMAGE_URL,
    weapon: null,
    skin: null,
    wear: null,
    stattrak: null,
    souvenir: null,
    phase: null,
    ...overrides,
});

const KARAMBIT = { weapon: "Karambit", skin: "Doppler", souvenir: false };

export const plainDopplerRow = (wear = WearName.FACTORY_NEW, stattrak = false): CatalogRow => {
    const name = `★ ${stattrak ? "StatTrak™ " : ""}Karambit | Doppler (${wear})`;
    return catalogRow({ ...KARAMBIT, marketHashName: name, name, wear, stattrak });
};

export const dopplerRow = (phase: DopplerPhase, wear = WearName.FACTORY_NEW, stattrak = false): CatalogRow => {
    const plain = plainDopplerRow(wear, stattrak);
    const imageUrl = `https://example.com/${phase}.png`;
    return { ...plain, marketHashName: PhasedItemName.of(plain.name, phase).getMarketHashName(), phase, imageUrl };
};

export const namedRows = (...names: string[]): CatalogRow[] =>
    names.map((marketHashName) => catalogRow({ marketHashName, name: marketHashName }));
