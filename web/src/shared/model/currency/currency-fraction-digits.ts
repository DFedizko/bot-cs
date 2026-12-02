import type { Currency } from "./currency";

export const CURRENCY_FRACTION_DIGITS: Readonly<Record<Currency, number>> = { COIN: 2, USD: 2, EUR: 2, GBP: 2 };
