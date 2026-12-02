import type { Currency } from "./currency";

export const CURRENCY_SYMBOLS: Readonly<Record<Currency, string | null>> = {
    COIN: null,
    USD: "$",
    EUR: "€",
    GBP: "£",
};
