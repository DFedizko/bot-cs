const SECOND_MS = 1_000;
const MINUTE_MS = 60 * SECOND_MS;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;
const JUST_NOW_MS = 5 * SECOND_MS;

export function formatAgo(ms: number): string {
    if (ms < JUST_NOW_MS) return "now";
    if (ms < MINUTE_MS) return `${Math.floor(ms / SECOND_MS)} s`;
    if (ms < HOUR_MS) return `${Math.floor(ms / MINUTE_MS)} min`;
    if (ms < DAY_MS) return `${Math.floor(ms / HOUR_MS)} h`;
    return `${Math.floor(ms / DAY_MS)} d`;
}
