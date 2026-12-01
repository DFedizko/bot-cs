import type { Currency } from "@/shared/model/currency/currency";
import { CURRENCY_UNIT_NAMES } from "@/shared/model/currency/currency-unit-names";
import { parseWholeAmount } from "@/shared/model/currency/parse-whole-amount";
import { parsePercentage } from "./parse-percentage";
import type { WantedItemDraft } from "./wanted-item-draft";

const LOWEST_PERCENTAGE = -100;
const HIGHEST_PERCENTAGE = 1000;
const PERCENTAGE_ERROR = "Enter a percentage, like −3";
const TOO_LOW_ERROR = "The max must be above −100%";
const TOO_HIGH_ERROR = "The max must be at most +1000%";

const validatePercentage = (text: string) => {
    const percentage = parsePercentage(text);
    if (percentage === null) return PERCENTAGE_ERROR;
    if (percentage <= LOWEST_PERCENTAGE) return TOO_LOW_ERROR;
    return percentage > HIGHEST_PERCENTAGE ? TOO_HIGH_ERROR : null;
};

const validateValue = (text: string, currency: Currency) =>
    parseWholeAmount(text) === null ? `Enter a whole number of ${CURRENCY_UNIT_NAMES[currency]} above zero` : null;

export const validateMax = ({ maxMode, percentage, value, currency }: WantedItemDraft): string | null =>
    maxMode === "percentage" ? validatePercentage(percentage) : validateValue(value, currency);
