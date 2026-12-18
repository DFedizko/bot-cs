import type { Currency } from "@/shared/model/currency/currency";
import { formatMoney } from "@/shared/model/currency/format-money";
import type { FormattedMoney } from "@/shared/model/currency/formatted-money";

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
