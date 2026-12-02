import { COIN_CURRENCY } from "./coin-currency";
import type { Currency } from "./currency";
import { formatAmount } from "./format-amount";
import type { FormattedMoney } from "./formatted-money";
import { CURRENCY_SYMBOLS } from "./currency-symbols";

export const formatMoney = (minorUnits: number, currency: Currency): FormattedMoney => ({
    text: `${CURRENCY_SYMBOLS[currency] ?? ""}${formatAmount(minorUnits, currency)}`,
    coin: currency === COIN_CURRENCY,
});
