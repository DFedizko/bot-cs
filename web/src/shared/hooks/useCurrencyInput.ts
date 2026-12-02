import { useLayoutEffect, useRef, useState } from "react";
import type { ChangeEvent, CompositionEvent, SyntheticEvent } from "react";
import type { Currency } from "@/shared/model/currency/currency";
import { formatAmount } from "@/shared/model/currency/format-amount";
import { readMinorUnits } from "@/shared/model/currency/read-minor-units";

type CurrencyInputOptions = {
    value: number;
    currency: Currency;
    onValueChange: (minorUnits: number) => void;
};

const NUMERIC = "numeric";
const FOCUSED = ":focus";
const SMALLEST_AMOUNT = 1;
const ANY_DIGIT = /\d/g;
const ZERO_DIGIT = "0";

const toPlaceholder = (currency: Currency) => formatAmount(SMALLEST_AMOUNT, currency).replace(ANY_DIGIT, ZERO_DIGIT);

const moveCaretToEnd = (input: HTMLInputElement | null) => {
    if (!input || !input.matches(FOCUSED) || input.selectionStart !== input.selectionEnd) return;
    const end = input.value.length;
    if (input.selectionStart !== end) input.setSelectionRange(end, end);
};

export function useCurrencyInput({ value, currency, onValueChange }: CurrencyInputOptions) {
    const ref = useRef<HTMLInputElement>(null);
    const [composing, setComposing] = useState<string | null>(null);
    const shown = composing ?? formatAmount(value, currency);
    useLayoutEffect(() => moveCaretToEnd(ref.current), [shown]);

    const onChange = (event: ChangeEvent<HTMLInputElement>) => {
        if ((event.nativeEvent as InputEvent).isComposing || composing !== null) {
            setComposing(event.target.value);
            return;
        }
        onValueChange(readMinorUnits(event.target.value, value));
    };

    const onCompositionStart = () => setComposing(shown);

    const onCompositionEnd = (event: CompositionEvent<HTMLInputElement>) => {
        setComposing(null);
        onValueChange(readMinorUnits(event.currentTarget.value, value));
    };

    const onSelect = (event: SyntheticEvent<HTMLInputElement>) => moveCaretToEnd(event.currentTarget);

    return {
        ref,
        value: shown,
        placeholder: toPlaceholder(currency),
        inputMode: NUMERIC,
        onChange,
        onCompositionStart,
        onCompositionEnd,
        onSelect,
    } as const;
}
