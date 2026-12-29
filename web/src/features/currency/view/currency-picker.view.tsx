import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/components/select";
import type { Currency } from "@/shared/model/currency/currency";
import type { CurrencyPickerViewModel } from "../view-model/useCurrencyPickerViewModel";

export function CurrencyPickerView({ currency, choices, changeCurrency }: CurrencyPickerViewModel) {
    return (
        <Select<Currency> value={currency} onValueChange={(chosen) => chosen !== null && changeCurrency(chosen)}>
            <SelectTrigger
                aria-label="Currency"
                className="h-9 gap-2 rounded-md border-line bg-transparent px-3 text-sm text-faint max-sm:gap-1 max-sm:px-2"
            >
                <span className="hidden sm:inline">Currency</span>
                <SelectValue className="font-mono font-medium text-ink" />
            </SelectTrigger>
            <SelectContent align="end" alignItemWithTrigger={false}>
                {choices.map((choice) => (
                    <SelectItem key={choice.value} value={choice.value}>
                        {choice.label}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
}
