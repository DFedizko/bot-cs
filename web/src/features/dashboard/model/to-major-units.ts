import type { Currency } from "@/shared/model/currency/currency";
import { CURRENCY_FRACTION_DIGITS } from "@/shared/model/currency/currency-fraction-digits";

const DECIMAL_BASE = 10;

export const toMajorUnits = (minorUnits: number, currency: Currency) =>
    minorUnits / DECIMAL_BASE ** CURRENCY_FRACTION_DIGITS[currency];
