import type { CustomPeriodDraft } from "./custom-period-draft";

export function pickRangeDay(draft: CustomPeriodDraft, day: Date): CustomPeriodDraft {
    const { fromDay, toDay, fromTime, toTime } = draft;
    if (!fromDay || toDay) return { fromTime, toTime, fromDay: day };
    if (day.getTime() < fromDay.getTime()) return { fromTime, toTime, fromDay: day, toDay: fromDay };
    return { fromTime, toTime, fromDay, toDay: day };
}
