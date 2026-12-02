import { CurrencyPickerView } from "./view/currency-picker.view";
import { useCurrencyPickerViewModel } from "./view-model/useCurrencyPickerViewModel";

export function CurrencyPickerScreen() {
    return <CurrencyPickerView {...useCurrencyPickerViewModel()} />;
}
