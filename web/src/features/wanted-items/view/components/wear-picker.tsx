import { useId } from "react";
import { ToggleGroup } from "@/shared/ui/components/toggle-group";
import { FilterChip } from "@/shared/ui/components/filter-chips";
import type { Wear } from "@/shared/model/wear/wear";
import type { WearChoice } from "../../model/wear-choice";

type WearPickerProps = { choices: Array<WearChoice>; checking: boolean; onChange: (wears: Array<Wear>) => void };

const pickedOf = (choices: Array<WearChoice>) => choices.filter(({ picked }) => picked).map(({ wear }) => wear);

export function WearPicker({ choices, checking, onChange }: WearPickerProps) {
    const labelId = useId();
    const pickWears = (values: Array<unknown>) =>
        onChange(choices.filter(({ wear }) => values.includes(wear)).map(({ wear }) => wear));
    if (checking)
        return (
            <p role="status" className="text-xs text-muted">
                Checking which wears exist…
            </p>
        );
    if (choices.length === 0) return null;
    return (
        <section className="flex flex-col gap-2">
            <span id={labelId} className="text-field-label text-ink">
                Wears
            </span>
            <ToggleGroup
                multiple
                aria-labelledby={labelId}
                value={pickedOf(choices)}
                onValueChange={pickWears}
                className="flex-wrap gap-2"
            >
                {choices.map(({ wear }) => (
                    <FilterChip key={wear} value={wear}>
                        {wear}
                    </FilterChip>
                ))}
            </ToggleGroup>
            <span className="text-xs text-muted">Each wear becomes its own wanted item, with the same max.</span>
        </section>
    );
}
