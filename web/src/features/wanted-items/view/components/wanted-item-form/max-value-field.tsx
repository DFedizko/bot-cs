import { useId } from "react";
import type { Ref } from "react";
import type { Currency } from "@/shared/model/currency/currency";
import { CurrencyInput } from "@/shared/ui/components/currency-input";
import { FieldLabel } from "@/shared/ui/components/field-label";
import { FieldHelp } from "./field-help";

const VALUE_HINT = "Bot bids up to this amount, whatever the recommended price.";

type MaxValueFieldProps = {
    inputRef?: Ref<HTMLInputElement>;
    value: number;
    currency: Currency;
    error: string | null;
    onChange: (value: number) => void;
};

export function MaxValueField({ inputRef, value, currency, error, onChange }: MaxValueFieldProps) {
    const id = useId();
    const helpId = `${id}-help`;
    const labelId = `${id}-label`;
    return (
        <fieldset className="flex flex-col gap-2">
            <FieldLabel id={labelId} htmlFor={id}>
                Max value
            </FieldLabel>
            <CurrencyInput
                ref={inputRef}
                id={id}
                currency={currency}
                value={value}
                aria-invalid={error !== null}
                aria-labelledby={labelId}
                aria-describedby={helpId}
                onValueChange={onChange}
            />
            <FieldHelp id={helpId} error={error} hint={VALUE_HINT} />
        </fieldset>
    );
}
