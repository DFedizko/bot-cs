import type { Currency } from "@/shared/model/currency/currency";
import { MOCK_UNITS_PER_COIN } from "./mock-units-per-coin";

export const toMockMinorUnits = (coinCents: number, currency: Currency) =>
    Math.round(coinCents * MOCK_UNITS_PER_COIN[currency]);
