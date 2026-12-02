import { useCurrencyPreferenceStore } from "@/shared/lib/store/currency-preference.store";
import { CURRENCY_CHOICES } from "../model/currency-choices";

export function useCurrencyPickerViewModel() {
    const currency = useCurrencyPreferenceStore((state) => state.currency);
    const changeCurrency = useCurrencyPreferenceStore((state) => state.changeCurrency);
    return { currency, choices: CURRENCY_CHOICES, changeCurrency };
}

export type CurrencyPickerViewModel = ReturnType<typeof useCurrencyPickerViewModel>;
