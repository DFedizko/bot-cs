import type { ActivityState } from "../activity/activity-state";
import { formatClockTime } from "../card/format-clock-time";

const startOfDay = (now: number) => new Date(now).setHours(0, 0, 0, 0);

export function describeToday({ today }: Pick<ActivityState, "today">, now: number): string {
    const { won, lost, left, sold, lostAndLeftSince } = today;
    const totals = `Today: ${won} won, ${lost} lost, ${left} left, ${sold} sold`;
    if (lostAndLeftSince <= startOfDay(now)) return totals;
    return `${totals} (lost and left since ${formatClockTime(lostAndLeftSince)})`;
}
