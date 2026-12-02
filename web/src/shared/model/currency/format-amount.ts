import type { Currency } from "./currency";
import { CURRENCY_FRACTION_DIGITS } from "./currency-fraction-digits";

const LOCALE = "en-US";
const DECIMAL_BASE = 10;
const DECIMAL_POINT = ".";
const PAD = "0";
const WHOLE_FORMAT = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });

const joinFraction = (whole: string, fraction: string) => (fraction ? `${whole}${DECIMAL_POINT}${fraction}` : whole);

export const formatAmount = (minorUnits: number, currency: Currency): string => {
    if (minorUnits <= 0) return "";
    const fractionDigits = CURRENCY_FRACTION_DIGITS[currency];
    const unit = DECIMAL_BASE ** fractionDigits;
    const fraction = fractionDigits > 0 ? String(minorUnits % unit).padStart(fractionDigits, PAD) : "";
    return joinFraction(WHOLE_FORMAT.format(Math.floor(minorUnits / unit)), fraction);
};
