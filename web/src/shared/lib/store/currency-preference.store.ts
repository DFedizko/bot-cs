import type { Currency } from "@/shared/model/currency/currency";
import { definePort } from "../define-port";

const CURRENCY_PREFERENCE_STORE_PORT = "CurrencyPreferenceStore";

export type CurrencyPreferenceState = {
    currency: Currency;
    changeCurrency: (currency: Currency) => void;
};

export type UseCurrencyPreferenceStore = <TValue>(selector: (state: CurrencyPreferenceState) => TValue) => TValue;

const { Provider, usePort } = definePort<UseCurrencyPreferenceStore>(CURRENCY_PREFERENCE_STORE_PORT);

export const CurrencyPreferenceStoreProvider = Provider;

export const useCurrencyPreferenceStore: UseCurrencyPreferenceStore = (selector) => usePort()(selector);
