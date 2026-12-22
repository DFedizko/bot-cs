import type { DashboardSearch } from "./dashboard-search";
import { FALLBACK_PRESET } from "./fallback-preset";
import type { PeriodPreset } from "./period-preset";
import { startsInFuture } from "./starts-in-future";

export function toShownPreset(search: DashboardSearch, now: Date): PeriodPreset {
    if (search.period !== "custom") return search.period;
    return !search.from || startsInFuture(search.from, now) ? FALLBACK_PRESET : search.period;
}
