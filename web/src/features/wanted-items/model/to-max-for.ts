import type { MaxFor } from "./max-for";
import { parsePercentage } from "./parse-percentage";
import type { WantedItemDraft } from "./wanted-item-draft";

const NOTHING = 0;

export const toMaxFor = ({ maxMode, percentage, value, currency }: WantedItemDraft): MaxFor =>
    maxMode === "percentage"
        ? { type: "percentage", value: parsePercentage(percentage) ?? NOTHING }
        : { type: "value", value, currency };
