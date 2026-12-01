import { COIN_CURRENCY } from "./coin-currency";
import { CURRENCIES } from "./currencies";
import type { Currency } from "./currency";
import type { FormattedMoney } from "./formatted-money";
import { MINOR_UNITS_PER_UNIT } from "./minor-units-per-unit";

const LOCALE = "en-US";
const FRACTION_DIGITS = 2;

const createFormat = (currency: Currency) =>
    currency === COIN_CURRENCY
        ? new Intl.NumberFormat(LOCALE, {
              minimumFractionDigits: FRACTION_DIGITS,
              maximumFractionDigits: FRACTION_DIGITS,
          })
        : new Intl.NumberFormat(LOCALE, { style: "currency", currency });

const FORMATS = new Map(CURRENCIES.map((currency) => [currency, createFormat(currency)]));

export const formatMoney = (minorUnits: number, currency: Currency): FormattedMoney => ({
    text: FORMATS.get(currency)?.format(minorUnits / MINOR_UNITS_PER_UNIT) ?? "",
    coin: currency === COIN_CURRENCY,
});
