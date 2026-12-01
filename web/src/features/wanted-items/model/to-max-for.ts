import { parseWholeAmount } from "@/shared/model/currency/parse-whole-amount";
import { toMinorUnits } from "@/shared/model/currency/to-minor-units";
import type { MaxFor } from "./max-for";
import { parsePercentage } from "./parse-percentage";
import type { WantedItemDraft } from "./wanted-item-draft";

const NOTHING = 0;

export const toMaxFor = ({ maxMode, percentage, value, currency }: WantedItemDraft): MaxFor =>
    maxMode === "percentage"
        ? { type: "percentage", value: parsePercentage(percentage) ?? NOTHING }
        : { type: "value", value: toMinorUnits(parseWholeAmount(value) ?? NOTHING), currency };
