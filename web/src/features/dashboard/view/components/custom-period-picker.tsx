import { useState } from "react";
import { Button } from "@/shared/ui/components/button";
import { Calendar } from "@/shared/ui/components/calendar";
import { Input } from "@/shared/ui/components/input";
import { PopoverTitle } from "@/shared/ui/components/popover";
import type { DashboardPeriodViewModel } from "../../view-model/hooks/useDashboardPeriod";

type CustomPeriodPickerProps = DashboardPeriodViewModel["picker"];

export function CustomPeriodPicker({
    now,
    weekStartsOn,
    initialDraft,
    close,
    pickDay,
    check,
    apply,
}: CustomPeriodPickerProps) {
    const [draft, setDraft] = useState(initialDraft);
    const { period, error } = check(draft);
    return (
        <>
            <PopoverTitle>Custom period</PopoverTitle>
            <Calendar
                mode="range"
                selected={{ from: draft.fromDay, to: draft.toDay }}
                onSelect={(_, day) => setDraft(pickDay(draft, day))}
                disabled={{ after: now }}
                endMonth={now}
                defaultMonth={draft.toDay ?? now}
                weekStartsOn={weekStartsOn}
            />
            <fieldset className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1 text-field-label text-muted">
                    Start time
                    <Input
                        type="time"
                        value={draft.fromTime}
                        onChange={(event) => setDraft({ ...draft, fromTime: event.target.value })}
                    />
                </label>
                <label className="flex flex-col gap-1 text-field-label text-muted">
                    End time
                    <Input
                        type="time"
                        value={draft.toTime}
                        onChange={(event) => setDraft({ ...draft, toTime: event.target.value })}
                    />
                </label>
            </fieldset>
            {error && (
                <p role="alert" className="text-helper text-danger">
                    {error}
                </p>
            )}
            <footer className="flex justify-end gap-2">
                <Button variant="ghost" onClick={close}>
                    Cancel
                </Button>
                <Button disabled={!period} onClick={() => period && apply(period)}>
                    Apply
                </Button>
            </footer>
        </>
    );
}
