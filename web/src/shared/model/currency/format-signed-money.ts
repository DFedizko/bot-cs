import type { Currency } from "./currency";
import { formatMoney } from "./format-money";
import type { FormattedMoney } from "./formatted-money";

const PLUS = "+";
const MINUS = "-";

const signOf = (minorUnits: number) => {
    if (minorUnits > 0) return PLUS;
    return minorUnits < 0 ? MINUS : "";
};

export const formatSignedMoney = (minorUnits: number, currency: Currency): FormattedMoney => {
    const { text, coin } = formatMoney(Math.abs(minorUnits), currency);
    return { text: `${signOf(minorUnits)}${text}`, coin };
};
