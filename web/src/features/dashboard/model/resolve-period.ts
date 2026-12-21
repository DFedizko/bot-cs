import type { DashboardSearch } from "./dashboard-search";
import type { Period } from "./period";
import type { PeriodPreset } from "./period-preset";
import { startOfDay } from "./start-of-day";
import type { WeekDay } from "./week-day";

const DAY_MS = 86_400_000;
const DAYS_PER_WEEK = 7;
const FIRST_DAY = 1;
const JANUARY = 0;
const ONE_MS = 1;
const ONE_YEAR = 1;

type PeriodResolver = (now: Date, weekStartsOn: WeekDay) => Period;

const startOfYear = (year: number) => new Date(year, JANUARY, FIRST_DAY);

const startOfWeek = (now: Date, weekStartsOn: WeekDay) => {
    const daysBack = (now.getDay() - weekStartsOn + DAYS_PER_WEEK) % DAYS_PER_WEEK;
    return new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysBack);
};

const RESOLVERS: Readonly<Record<Exclude<PeriodPreset, "custom">, PeriodResolver>> = {
    today: (now) => ({ from: startOfDay(now), to: now }),
    "last-24-hours": (now) => ({ from: new Date(now.getTime() - DAY_MS), to: now }),
    "this-week": (now, weekStartsOn) => ({ from: startOfWeek(now, weekStartsOn), to: now }),
    "this-month": (now) => ({ from: new Date(now.getFullYear(), now.getMonth(), FIRST_DAY), to: now }),
    "this-year": (now) => ({ from: startOfYear(now.getFullYear()), to: now }),
    "last-year": (now) => ({
        from: startOfYear(now.getFullYear() - ONE_YEAR),
        to: new Date(startOfYear(now.getFullYear()).getTime() - ONE_MS),
    }),
};

const earlierOf = (instant: Date, now: Date) => (instant.getTime() > now.getTime() ? now : instant);

const FALLBACK_PRESET = "this-month";

const startsInFuture = (from: string, now: Date) => new Date(from).getTime() > now.getTime();

export function resolvePeriod(search: DashboardSearch, now: Date, weekStartsOn: WeekDay): Period {
    if (search.period !== "custom") return RESOLVERS[search.period](now, weekStartsOn);
    if (!search.from || !search.to || startsInFuture(search.from, now))
        return RESOLVERS[FALLBACK_PRESET](now, weekStartsOn);
    return { from: new Date(search.from), to: earlierOf(new Date(search.to), now) };
}
