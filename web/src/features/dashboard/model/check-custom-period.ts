import type { CustomPeriodDraft } from "./custom-period-draft";
import type { Period } from "./period";

export type CustomPeriodCheck = { period: Period | null; error: string | null };

const TIME_SEPARATOR = ":";
const MISSING_DAYS = "Pick a start and an end day";
const MISSING_TIMES = "Pick a start and an end time";
const ENDS_IN_FUTURE = "The period can't end in the future";
const STARTS_AFTER_END = "The period can't start after it ends";

const atTime = (day: Date, time: string) => {
    const [hours = 0, minutes = 0] = time.split(TIME_SEPARATOR).map(Number);
    return new Date(day.getFullYear(), day.getMonth(), day.getDate(), hours, minutes);
};

const findError = ({ from, to }: Period, now: Date) => {
    if (to.getTime() > now.getTime()) return ENDS_IN_FUTURE;
    return from.getTime() > to.getTime() ? STARTS_AFTER_END : null;
};

export function checkCustomPeriod(draft: CustomPeriodDraft, now: Date): CustomPeriodCheck {
    if (!draft.fromDay || !draft.toDay) return { period: null, error: MISSING_DAYS };
    if (!draft.fromTime || !draft.toTime) return { period: null, error: MISSING_TIMES };
    const period = { from: atTime(draft.fromDay, draft.fromTime), to: atTime(draft.toDay, draft.toTime) };
    const error = findError(period, now);
    return { period: error ? null : period, error };
}
