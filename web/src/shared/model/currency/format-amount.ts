import type { Currency } from "./currency";
import { CURRENCY_FRACTION_DIGITS } from "./currency-fraction-digits";

const LOCALE = "en-US";
const DECIMAL_BASE = 10;
const PAD = "0";
const MINUS = "-";
const DECIMAL_PART = "decimal";
const SAMPLE_WITH_DECIMAL = 1.5;
const WHOLE_FORMAT = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const DECIMAL_SEPARATOR =
    new Intl.NumberFormat(LOCALE).formatToParts(SAMPLE_WITH_DECIMAL).find(({ type }) => type === DECIMAL_PART)?.value ??
    "";

const joinFraction = (whole: string, fraction: string) =>
    fraction ? `${whole}${DECIMAL_SEPARATOR}${fraction}` : whole;

export const formatAmount = (minorUnits: number, currency: Currency): string => {
    const fractionDigits = CURRENCY_FRACTION_DIGITS[currency];
    const unit = DECIMAL_BASE ** fractionDigits;
    const size = Math.abs(minorUnits);
    const fraction = fractionDigits > 0 ? String(size % unit).padStart(fractionDigits, PAD) : "";
    const sign = minorUnits < 0 ? MINUS : "";
    return `${sign}${joinFraction(WHOLE_FORMAT.format(Math.floor(size / unit)), fraction)}`;
};
