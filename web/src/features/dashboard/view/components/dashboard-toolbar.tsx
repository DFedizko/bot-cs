import { CalendarRange } from "lucide-react";
import { Button } from "@/shared/ui/components/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/components/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/components/select";
import type { PeriodPreset } from "../../model/period-preset";
import type { DashboardPeriodViewModel } from "../../view-model/hooks/useDashboardPeriod";
import { CustomPeriodPicker } from "./custom-period-picker";

type DashboardToolbarProps = DashboardPeriodViewModel & { rangeText: string };

export function DashboardToolbar({ preset, choices, rangeText, selectPreset, picker }: DashboardToolbarProps) {
    return (
        <header className="flex shrink-0 flex-wrap items-center gap-3">
            <Select<PeriodPreset>
                value={preset}
                items={choices}
                onValueChange={(chosen) => chosen !== null && selectPreset(chosen)}
            >
                <SelectTrigger
                    aria-label="Period"
                    className="h-9 min-w-40 rounded-md border-line px-3 text-sm text-ink"
                >
                    <SelectValue />
                </SelectTrigger>
                <SelectContent align="start" alignItemWithTrigger={false}>
                    {choices.map((choice) => (
                        <SelectItem key={choice.value} value={choice.value}>
                            {choice.label}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
            <Popover open={picker.isOpen} onOpenChange={(open) => (open ? picker.open() : picker.close())}>
                <PopoverTrigger
                    render={
                        <Button
                            variant="ghost"
                            className="h-9 text-figure text-muted max-md:h-auto max-md:min-h-9 max-md:shrink max-md:whitespace-normal"
                        />
                    }
                >
                    <CalendarRange data-icon="inline-start" aria-hidden />
                    {rangeText}
                </PopoverTrigger>
                <PopoverContent align="start">{picker.isOpen && <CustomPeriodPicker {...picker} />}</PopoverContent>
            </Popover>
        </header>
    );
}
