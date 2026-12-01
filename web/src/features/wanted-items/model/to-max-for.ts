import { coinsToCoinCents } from "@/shared/model/coin/coins-to-coin-cents";
import { parseWholeCoins } from "@/shared/model/coin/parse-whole-coins";
import type { MaxFor } from "./max-for";
import { parsePercentage } from "./parse-percentage";
import type { WantedItemDraft } from "./wanted-item-draft";

const NOTHING = 0;

export const toMaxFor = ({ maxMode, percentage, value }: WantedItemDraft): MaxFor =>
    maxMode === "percentage"
        ? { type: "percentage", value: parsePercentage(percentage) ?? NOTHING }
        : { type: "value", value: coinsToCoinCents(parseWholeCoins(value) ?? NOTHING) };
