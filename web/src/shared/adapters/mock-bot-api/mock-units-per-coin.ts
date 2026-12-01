import type { Currency } from "@/shared/model/currency/currency";

const USD_PER_COIN = 0.6142808;
const USD_PER_EUR = 1.0935;
const GBP_PER_EUR = 0.8373;
const EUR_PER_COIN = USD_PER_COIN / USD_PER_EUR;

export const MOCK_UNITS_PER_COIN: Readonly<Record<Currency, number>> = {
    COIN: 1,
    USD: USD_PER_COIN,
    EUR: EUR_PER_COIN,
    GBP: EUR_PER_COIN * GBP_PER_EUR,
};
