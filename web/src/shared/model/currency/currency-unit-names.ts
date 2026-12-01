import type { Currency } from "./currency";

export const CURRENCY_UNIT_NAMES: Readonly<Record<Currency, string>> = {
    COIN: "coins",
    USD: "dollars",
    EUR: "euros",
    GBP: "pounds",
};
