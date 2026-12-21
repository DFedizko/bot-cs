import { useState } from "react";
import { checkCustomPeriod } from "../../model/check-custom-period";
import type { CustomPeriodDraft } from "../../model/custom-period-draft";
import type { DashboardPeriod } from "../../model/dashboard-period";
import type { DashboardSearch, SearchChangeOptions } from "../../model/dashboard-search";
import { formatPeriodRange } from "../../model/format-period-range";
import type { Period } from "../../model/period";
import { PERIOD_CHOICES } from "../../model/period-choices";
import type { PeriodPreset } from "../../model/period-preset";
import { pickRangeDay } from "../../model/pick-range-day";
import { resolvePeriod } from "../../model/resolve-period";
import { toCustomDraft } from "../../model/to-custom-draft";
import { useUserCalendar } from "../ports/user-calendar";
import { usePeriodNow } from "./usePeriodNow";

const CUSTOM: PeriodPreset = "custom";

type ChangeSearch = (search: DashboardSearch, options?: SearchChangeOptions) => void;

export function useDashboardPeriod(search: DashboardSearch, onSearchChange: ChangeSearch) {
    const calendar = useUserCalendar();
    const now = usePeriodNow(search, calendar);
    const [pickerNow, setPickerNow] = useState<Date | null>(null);
    const range = resolvePeriod(search, now, calendar.weekStartsOn());
    const period: DashboardPeriod = { ...range, timeZone: calendar.timeZone() };
    const openPicker = () => setPickerNow(calendar.now());
    const applyCustom = ({ from, to }: Period) => {
        setPickerNow(null);
        onSearchChange({ ...search, period: CUSTOM, from: from.toISOString(), to: to.toISOString() });
    };
    return {
        period,
        preset: search.period,
        choices: PERIOD_CHOICES,
        rangeText: formatPeriodRange(range, now),
        selectPreset: (preset: PeriodPreset) =>
            preset === CUSTOM ? openPicker() : onSearchChange({ period: preset, months: search.months }),
        picker: {
            isOpen: pickerNow !== null,
            now: pickerNow ?? now,
            weekStartsOn: calendar.weekStartsOn(),
            initialDraft: toCustomDraft(range),
            open: openPicker,
            close: () => setPickerNow(null),
            pickDay: pickRangeDay,
            check: (draft: CustomPeriodDraft) => checkCustomPeriod(draft, pickerNow ?? now),
            apply: applyCustom,
        },
    };
}

export type DashboardPeriodViewModel = ReturnType<typeof useDashboardPeriod>;
