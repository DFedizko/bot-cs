import { useState } from "react";
import { checkCustomPeriod } from "../../model/check-custom-period";
import type { CustomPeriodDraft } from "../../model/custom-period-draft";
import type { DashboardSearch } from "../../model/dashboard-search";
import { formatPeriodRange } from "../../model/format-period-range";
import type { Period } from "../../model/period";
import { PERIOD_CHOICES } from "../../model/period-choices";
import type { PeriodPreset } from "../../model/period-preset";
import type { PeriodRequest } from "../../model/period-request";
import { pickRangeDay } from "../../model/pick-range-day";
import { resolvePeriod } from "../../model/resolve-period";
import { toCustomDraft } from "../../model/to-custom-draft";
import { useUserCalendar } from "../ports/user-calendar";

const CUSTOM: PeriodPreset = "custom";
const KEY_SEPARATOR = "|";

export function useDashboardPeriod(search: DashboardSearch, onSearchChange: (search: DashboardSearch) => void) {
    const calendar = useUserCalendar();
    const [pickerNow, setPickerNow] = useState<Date | null>(null);
    const now = calendar.now();
    const range = resolvePeriod(search, now, calendar.weekStartsOn());
    const request: PeriodRequest = {
        key: [search.period, search.from, search.to, calendar.timeZone()].join(KEY_SEPARATOR),
        resolve: () => ({
            ...resolvePeriod(search, calendar.now(), calendar.weekStartsOn()),
            timeZone: calendar.timeZone(),
        }),
    };
    const openPicker = () => setPickerNow(calendar.now());
    const applyCustom = ({ from, to }: Period) => {
        setPickerNow(null);
        onSearchChange({ ...search, period: CUSTOM, from: from.toISOString(), to: to.toISOString() });
    };
    return {
        request,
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
