import { useId, useImperativeHandle } from "react";
import type { ComponentProps } from "react";
import { useCurrencyInput } from "@/shared/hooks/useCurrencyInput";
import { cn } from "@/shared/lib/cn";
import type { Currency } from "@/shared/model/currency/currency";
import { CURRENCY_NAMES } from "@/shared/model/currency/currency-names";
import { CURRENCY_SYMBOLS } from "@/shared/model/currency/currency-symbols";
import { CoinMark } from "./coin-mark";

type OwnedInputProps =
    | "value"
    | "defaultValue"
    | "onChange"
    | "onSelect"
    | "onCompositionStart"
    | "onCompositionEnd"
    | "inputMode"
    | "placeholder"
    | "type";

type CurrencyInputProps = Omit<ComponentProps<"input">, OwnedInputProps> & {
    currency: Currency;
    value: number;
    onValueChange: (minorUnits: number) => void;
};

const ID_SEPARATOR = " ";

const joinIds = (...ids: Array<string | undefined>) => ids.filter(Boolean).join(ID_SEPARATOR) || undefined;

export function CurrencyInput({
    ref,
    currency,
    value,
    onValueChange,
    className,
    "aria-labelledby": labelledBy,
    "aria-describedby": describedBy,
    ...props
}: CurrencyInputProps) {
    const currencyId = useId();
    const { ref: inputRef, ...inputProps } = useCurrencyInput({ value, currency, onValueChange });
    const symbol = CURRENCY_SYMBOLS[currency];
    const namedByLabel = labelledBy !== undefined;
    useImperativeHandle(ref, () => inputRef.current as HTMLInputElement);
    return (
        <span
            className={cn(
                "flex h-11 items-center gap-2 rounded-md border border-line bg-surface-2 px-4 focus-within:border-accent focus-within:ring-3 focus-within:ring-accent/25 has-aria-invalid:border-danger has-aria-invalid:ring-3 has-aria-invalid:ring-danger/20",
                className,
            )}
        >
            {symbol ? (
                <span aria-hidden className="font-mono text-lg font-medium text-muted">
                    {symbol}
                </span>
            ) : (
                <CoinMark className="size-4" />
            )}
            <input
                autoComplete="off"
                className="min-w-0 flex-1 bg-transparent text-right font-mono text-lg font-medium text-ink outline-none"
                {...props}
                ref={inputRef}
                type="text"
                aria-labelledby={namedByLabel ? joinIds(labelledBy, currencyId) : undefined}
                aria-describedby={namedByLabel ? describedBy : joinIds(currencyId, describedBy)}
                {...inputProps}
            />
            <span id={currencyId} className="sr-only">
                {CURRENCY_NAMES[currency]}
            </span>
        </span>
    );
}
