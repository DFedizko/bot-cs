import { Coins } from "lucide-react";
import { useId, useImperativeHandle } from "react";
import type { ComponentProps } from "react";
import { useCurrencyInput } from "@/shared/hooks/useCurrencyInput";
import { cn } from "@/shared/lib/cn";
import type { Currency } from "@/shared/model/currency/currency";
import { CURRENCY_NAMES } from "@/shared/model/currency/currency-names";
import { CURRENCY_SYMBOLS } from "@/shared/model/currency/currency-symbols";

type CurrencyInputProps = Omit<ComponentProps<"input">, "value" | "onChange" | "defaultValue"> & {
    currency: Currency;
    value: number;
    onValueChange: (minorUnits: number) => void;
};

const COIN_STROKE = 2;
const DESCRIPTION_SEPARATOR = " ";

export function CurrencyInput({
    ref,
    currency,
    value,
    onValueChange,
    className,
    "aria-describedby": describedBy,
    ...props
}: CurrencyInputProps) {
    const currencyId = useId();
    const { ref: inputRef, ...inputProps } = useCurrencyInput({ value, currency, onValueChange });
    const symbol = CURRENCY_SYMBOLS[currency];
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
                <Coins aria-hidden className="size-4 shrink-0 text-rarity-contraband" strokeWidth={COIN_STROKE} />
            )}
            <input
                ref={inputRef}
                type="text"
                autoComplete="off"
                aria-describedby={[currencyId, describedBy].filter(Boolean).join(DESCRIPTION_SEPARATOR)}
                className="min-w-0 flex-1 bg-transparent text-right font-mono text-lg font-medium text-ink outline-none"
                {...inputProps}
                {...props}
            />
            <span id={currencyId} className="sr-only">
                {CURRENCY_NAMES[currency]}
            </span>
        </span>
    );
}
