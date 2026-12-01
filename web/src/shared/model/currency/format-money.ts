import type { Currency } from "./currency";
import type { FormattedMoney } from "./formatted-money";
import { MINOR_UNITS_PER_UNIT } from "./minor-units-per-unit";

const LOCALE = "en-US";
const FRACTION_DIGITS = 2;
const COIN = "COIN";
const COIN_FORMAT = new Intl.NumberFormat(LOCALE, {
    minimumFractionDigits: FRACTION_DIGITS,
    maximumFractionDigits: FRACTION_DIGITS,
});

const formatCurrency = (amount: number, currency: Currency) =>
    new Intl.NumberFormat(LOCALE, { style: "currency", currency }).format(amount);

export const formatMoney = (minorUnits: number, currency: Currency): FormattedMoney => {
    const amount = minorUnits / MINOR_UNITS_PER_UNIT;
    if (currency === COIN) return { text: COIN_FORMAT.format(amount), coin: true };
    return { text: formatCurrency(amount, currency), coin: false };
};
