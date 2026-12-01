import { coinCentsToWholeCoins } from "@/shared/model/coin/coin-cents-to-whole-coins";
import { DEFAULT_PERCENTAGE } from "./default-percentage";
import { findWear } from "./find-wear";
import type { MaxFor } from "./max-for";
import type { WantedItem } from "./wanted-item";
import type { WantedItemDraft } from "./wanted-item-draft";

const toMaxFields = (maxFor: MaxFor): Pick<WantedItemDraft, "maxMode" | "percentage" | "value"> =>
    maxFor.type === "percentage"
        ? { maxMode: "percentage", percentage: String(maxFor.value), value: "" }
        : { maxMode: "value", percentage: DEFAULT_PERCENTAGE, value: String(coinCentsToWholeCoins(maxFor.value)) };

export const createEditDraft = ({ maxFor, criteria, enabled }: WantedItem): WantedItemDraft => ({
    ...toMaxFields(maxFor),
    wear: findWear(criteria),
    enabled,
});
