import type { Currency } from "@/shared/model/currency/currency";
import { CURRENCY_SYMBOLS } from "@/shared/model/currency/currency-symbols";

const LOCALE = "en-US";
const MINUS = "-";
const ZERO = 0;
const COMPACT = new Intl.NumberFormat(LOCALE, { notation: "compact", maximumFractionDigits: 1 });

export const formatAxisAmount = (value: number, currency: Currency) =>
    `${value < ZERO ? MINUS : ""}${CURRENCY_SYMBOLS[currency] ?? ""}${COMPACT.format(Math.abs(value))}`;
