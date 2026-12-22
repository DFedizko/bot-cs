import type { DashboardSearch } from "./dashboard-search";
import { DEFAULT_DASHBOARD_SEARCH } from "./default-dashboard-search";
import { readForecastMonths } from "./read-forecast-months";
import { PERIOD_PRESETS } from "./period-presets";

const CUSTOM = "custom";

export type RawDashboardSearch = Partial<Record<keyof DashboardSearch, unknown>>;

const pickOne = <TValue>(allowed: ReadonlyArray<TValue>, value: unknown, fallback: TValue): TValue =>
    allowed.find((candidate) => candidate === value) ?? fallback;

const readInstant = (value: unknown) => (typeof value === "string" ? Date.parse(value) : Number.NaN);

const readCustomRange = ({ from, to }: RawDashboardSearch) => {
    const start = readInstant(from);
    const end = readInstant(to);
    if (Number.isNaN(start) || Number.isNaN(end) || start > end) return null;
    return { from: new Date(start).toISOString(), to: new Date(end).toISOString() };
};

export function validateDashboardSearch(search: RawDashboardSearch): DashboardSearch {
    const months = readForecastMonths(search.months);
    const period = pickOne(PERIOD_PRESETS, search.period, DEFAULT_DASHBOARD_SEARCH.period);
    if (period !== CUSTOM) return { period, months };
    const range = readCustomRange(search);
    return range ? { period, ...range, months } : { period: DEFAULT_DASHBOARD_SEARCH.period, months };
}
