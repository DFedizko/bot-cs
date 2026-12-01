import { isWear } from "@/shared/model/wear/is-wear";
import type { Wear } from "@/shared/model/wear/wear";
import { findWear } from "./find-wear";
import type { WantedItem } from "./wanted-item";

export const toWearChoices = ({ catalog, criteria }: WantedItem): Array<Wear> => {
    const wears = [catalog?.wear ?? null, findWear(criteria)].filter(isWear);
    return [...new Set(wears)];
};
