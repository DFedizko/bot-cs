import type { ActivityState } from "../activity/activity-state";

const PAUSED = "Bidding paused. Deliveries and sales continue";
const RESUMED = "Bidding resumed";

export function describePause(before: ActivityState | null, after: ActivityState | null): ReadonlyArray<string> {
    if (!before || !after || before.bidding.paused === after.bidding.paused) return [];
    return [after.bidding.paused ? PAUSED : RESUMED];
}
