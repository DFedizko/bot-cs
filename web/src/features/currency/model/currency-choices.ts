import { CURRENCIES } from "@/shared/model/currency/currencies";
import type { Currency } from "@/shared/model/currency/currency";
import { CURRENCY_NAMES } from "@/shared/model/currency/currency-names";
import { CURRENCY_SYMBOLS } from "@/shared/model/currency/currency-symbols";
import type { CurrencyChoice } from "./currency-choice";

const toChoice = (currency: Currency): CurrencyChoice => {
    const symbol = CURRENCY_SYMBOLS[currency];
    const name = CURRENCY_NAMES[currency];
    return { value: currency, label: symbol ? `${name} (${symbol})` : name };
};

export const CURRENCY_CHOICES: ReadonlyArray<CurrencyChoice> = CURRENCIES.map(toChoice);
