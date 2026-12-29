import { DopplerPhase } from "@/contexts/shared-kernel/domain/doppler-phase";
import { WearName } from "@/contexts/shared-kernel/domain/wear-name";
import { Rarity } from "@/contexts/shared-kernel/domain/rarity";
import { ItemType } from "@/contexts/shared-kernel/domain/item-type";
import { CS2StickerRarity } from "@/contexts/shared-kernel/domain/sticker-rarity";
import type { CatalogItemDto } from "../../application/search-catalog-items/search-catalog-items.response";

export const SEARCH_TEXT_EXAMPLE = "awp asii";

const WITHOUT_SKIN_DETAILS = { weapon: null, skin: null, wear: null, stattrak: null, souvenir: null, phase: null };

export const CATALOG_ITEM_EXAMPLE: CatalogItemDto = {
    type: ItemType.SKIN,
    marketHashName: "AWP | Asiimov (Field-Tested)",
    name: "AWP | Asiimov (Field-Tested)",
    rarity: Rarity.COVERT,
    imageUrl:
        "https://community.akamai.steamstatic.com/economy/image/i0CoZ81Ui0m-9KwlBY1L_18myuGuq1wfhWSaZgMttyVfPaERSR0Wqmu7LAocGIGz3UqlXOLrxM-vMGmW8VNxu5Dx60noTyLwiYbf_jdk7uW-V6V-Kf2cGFidxOp_pewnF3nhxEt0sGnSzN76dH3GOg9xC8FyEORftRe-x9PuYurq71bW3d8UnjK-0H0YSTpMGQ",
    weapon: "AWP",
    skin: "Asiimov",
    wear: WearName.FIELD_TESTED,
    stattrak: false,
    souvenir: false,
    phase: null,
};

export const VANILLA_ITEM_EXAMPLE: CatalogItemDto = {
    type: ItemType.SKIN,
    marketHashName: "★ Karambit",
    name: "★ Karambit",
    rarity: Rarity.COVERT,
    imageUrl:
        "https://community.akamai.steamstatic.com/economy/image/i0CoZ81Ui0m-9KwlBY1L_18myuGuq1wfhWSaZgMttyVfPaERSR0Wqmu7LAocGJKz2lu_XuWbwcuyMESA4Fdl-4nnpU7iQA3-kKnr8ytd6s2labZsLfKaGinEx-0u5LhqGHrjlElz52jRmN2sd3yfb1NzWZVwRbNeu0S5k9WxMuvh-UWA3ObnwJvj",
    weapon: "Karambit",
    skin: null,
    wear: null,
    stattrak: false,
    souvenir: false,
    phase: null,
};

export const DOPPLER_ITEM_EXAMPLE: CatalogItemDto = {
    type: ItemType.SKIN,
    marketHashName: "★ Karambit | Doppler (Factory New) - Ruby",
    name: "★ Karambit | Doppler (Factory New)",
    rarity: Rarity.COVERT,
    imageUrl:
        "https://community.akamai.steamstatic.com/economy/image/i0CoZ81Ui0m-9KwlBY1L_18myuGuq1wfhWSaZgMttyVfPaERSR0Wqmu7LAocGIGz3UqlXOLrxM-vMGmW8VNxu5Dx60noTyL6kJ_m-B1Q7uCvZaZkNM-SA1iC1Oxvj-xoXSu_kBQ9tjm6lob-KT-JbgMoW8Z5Ee8Isha9k9K1YeLr7wXci4wQzyqsjCxBuytssrkLV6Ek-LqX0V8zRrFpiQ",
    weapon: "Karambit",
    skin: "Doppler",
    wear: WearName.FACTORY_NEW,
    stattrak: false,
    souvenir: false,
    phase: DopplerPhase.RUBY,
};

export const STICKER_ITEM_EXAMPLE: CatalogItemDto = {
    type: ItemType.STICKER,
    marketHashName: "Sticker | Crown (Foil)",
    name: "Sticker | Crown (Foil)",
    rarity: CS2StickerRarity.EXOTIC,
    imageUrl:
        "https://community.akamai.steamstatic.com/economy/image/i0CoZ81Ui0m-9KwlBY1L_18myuGuq1wfhWSaZgMttyVfPaERSR0Wqmu7LAocGJai0ki7VeTHjNm1PHic4ERmpsj3-FbwTyL3kZ_ssycDt6v4PvU_dvTGDWGWl-xwtLZoS36ykB4ltTvXy42seS_EPFQpC8BuBbldJQkRI1c",
    ...WITHOUT_SKIN_DETAILS,
};

export const CASE_ITEM_EXAMPLE: CatalogItemDto = {
    type: ItemType.CASE,
    marketHashName: "Kilowatt Case",
    name: "Kilowatt Case",
    rarity: CS2StickerRarity.BASE_GRADE,
    imageUrl:
        "https://community.akamai.steamstatic.com/economy/image/i0CoZ81Ui0m-9KwlBY1L_18myuGuq1wfhWSaZgMttyVfPaERSR0Wqmu7LAocGJKz2lu_XsnXwtmkJjSU91dh8bj35VTqVBP4io_frnEVvqf_a6VoIfGSXz7Hlbwg57QwSS_mxhl15jiGyN37c3_GZw91W8BwRflK7EfKsa2sfw",
    ...WITHOUT_SKIN_DETAILS,
};
