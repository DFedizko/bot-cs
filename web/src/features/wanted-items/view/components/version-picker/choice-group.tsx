import { useId } from "react";
import { FilterChip } from "@/shared/ui/components/filter-chips";
import { ToggleGroup } from "@/shared/ui/components/toggle-group";

type ChoiceGroupProps<TValue extends string> = {
    label: string;
    values: Array<TValue>;
    picked: Array<TValue>;
    onChange: (picked: Array<TValue>) => void;
};

export function ChoiceGroup<TValue extends string>({ label, values, picked, onChange }: ChoiceGroupProps<TValue>) {
    const labelId = useId();
    if (values.length === 0) return null;
    return (
        <div className="flex flex-col gap-2">
            <span id={labelId} className="text-field-label text-ink">
                {label}
            </span>
            <ToggleGroup
                multiple
                aria-labelledby={labelId}
                value={picked}
                onValueChange={(pressed: Array<unknown>) => onChange(values.filter((value) => pressed.includes(value)))}
                className="flex-wrap gap-2"
            >
                {values.map((value) => (
                    <FilterChip key={value} value={value}>
                        {value}
                    </FilterChip>
                ))}
            </ToggleGroup>
        </div>
    );
}
