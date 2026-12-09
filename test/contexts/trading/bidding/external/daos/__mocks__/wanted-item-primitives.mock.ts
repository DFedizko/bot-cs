import { ItemType } from "@/contexts/shared-kernel/domain/item-type";
import { WearName } from "@/contexts/shared-kernel/domain/wear-name";
import { Rarity } from "@/contexts/shared-kernel/domain/rarity";
import { maxForPercentage } from "@/contexts/trading/bidding/domain/wanted-item/__builders__/max-for.builder";
import { ADDED_AT } from "@/contexts/trading/bidding/domain/wanted-item/__builders__/wanted-item.builder";
import type { WantedItemPrimitives } from "@/contexts/trading/bidding/domain/wanted-item/wanted-item";
import type { CatalogDetailsDto } from "@/contexts/trading/bidding/application/list-wanted-items/catalog-details.gateway";

export const ACCOUNT_ID = 1;
export const OTHER_ACCOUNT_ID = 2;
export const ASIIMOV = "AWP | Asiimov (Field-Tested)";
export const REDLINE = "AK-47 | Redline (Field-Tested)";
export const VULCAN = "AK-47 | Vulcan (Field-Tested)";
export const ADDED_AT_ISO = new Date(ADDED_AT).toISOString();

type PrimitivesOverrides = Partial<WantedItemPrimitives> & Pick<WantedItemPrimitives, "name">;

export const wantedItemPrimitives = (overrides: PrimitivesOverrides): WantedItemPrimitives => ({
    accountId: ACCOUNT_ID,
    maxFor: maxForPercentage("-3"),
    enabled: true,
    addedAt: ADDED_AT,
    ...overrides,
});

export const catalogDetails = (overrides: Partial<CatalogDetailsDto> = {}): CatalogDetailsDto => ({
    type: ItemType.SKIN,
    imageUrl: "https://community.akamai.steamstatic.com/economy/image/asiimov",
    rarity: Rarity.COVERT,
    weapon: "AWP",
    skin: "Asiimov",
    wear: WearName.FIELD_TESTED,
    stattrak: false,
    souvenir: false,
    ...overrides,
});
