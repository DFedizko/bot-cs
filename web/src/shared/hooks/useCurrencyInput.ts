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
const NO_AMOUNT = 0;

const toShown = (value: number, currency: Currency) => (value > NO_AMOUNT ? formatAmount(value, currency) : "");

const moveCaretToEnd = (input: HTMLInputElement | null) => {
    if (!input || !input.matches(FOCUSED) || input.selectionStart !== input.selectionEnd) return;
    const end = input.value.length;
    if (input.selectionStart !== end) input.setSelectionRange(end, end);
};

export function useCurrencyInput({ value, currency, onValueChange }: CurrencyInputOptions) {
    const ref = useRef<HTMLInputElement>(null);
    const [composing, setComposing] = useState<string | null>(null);
    const shown = composing ?? toShown(value, currency);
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
        placeholder: formatAmount(NO_AMOUNT, currency),
        inputMode: NUMERIC,
        onChange,
        onCompositionStart,
        onCompositionEnd,
        onSelect,
    } as const;
}
