import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { CurrencyPreferenceState } from "@/shared/lib/store/currency-preference.store";
import { DEFAULT_CURRENCY } from "@/shared/model/currency/default-currency";
import { isCurrency } from "@/shared/model/currency/is-currency";

const STORAGE_KEY = "bot-cs.currency-preference";

type KeptPreference = Partial<Pick<CurrencyPreferenceState, "currency">> | undefined;

const keepCurrency = ({ currency }: CurrencyPreferenceState) => ({ currency });

const restoreCurrency = (kept: unknown, current: CurrencyPreferenceState): CurrencyPreferenceState => {
    const currency = (kept as KeptPreference)?.currency;
    return isCurrency(currency) ? { ...current, currency } : current;
};

export const useCurrencyPreferenceStore = create<CurrencyPreferenceState>()(
    persist(
        (set) => ({
            currency: DEFAULT_CURRENCY,
            changeCurrency: (currency) => set({ currency }),
        }),
        {
            name: STORAGE_KEY,
            storage: createJSONStorage(() => localStorage),
            partialize: keepCurrency,
            merge: restoreCurrency,
        },
    ),
);
