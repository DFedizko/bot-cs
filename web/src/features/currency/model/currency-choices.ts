import type { CurrencyChoice } from "./currency-choice";

export const CURRENCY_CHOICES: ReadonlyArray<CurrencyChoice> = [
    { value: "COIN", label: "Coins" },
    { value: "USD", label: "US dollars ($)" },
    { value: "EUR", label: "Euros (€)" },
    { value: "GBP", label: "British pounds (£)" },
];
