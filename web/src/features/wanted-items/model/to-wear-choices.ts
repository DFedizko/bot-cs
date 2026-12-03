import type { Wear } from "@/shared/model/wear/wear";
import { WEARS } from "@/shared/model/wear/wears";
import type { CatalogItem } from "./catalog-item";
import type { WearChoice } from "./wear-choice";

const FEWEST_WEARS_TO_CHOOSE = 2;

export const toWearChoices = (wears: ReadonlyArray<CatalogItem>, picked: ReadonlyArray<Wear>): Array<WearChoice> => {
    const existing = WEARS.filter((wear) => wears.some((item) => item.wear === wear));
    if (existing.length < FEWEST_WEARS_TO_CHOOSE) return [];
    return existing.map((wear) => ({ wear, picked: picked.includes(wear) }));
};
