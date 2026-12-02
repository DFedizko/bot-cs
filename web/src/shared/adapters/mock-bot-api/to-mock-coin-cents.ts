import type { Currency } from "@/shared/model/currency/currency";
import { DEFAULT_CURRENCY } from "@/shared/model/currency/default-currency";
import { MOCK_UNITS_PER_COIN } from "./mock-units-per-coin";

export const toMockCoinCents = (minorUnits: number, currency: Currency = DEFAULT_CURRENCY) =>
    Math.round(minorUnits / MOCK_UNITS_PER_COIN[currency]);
