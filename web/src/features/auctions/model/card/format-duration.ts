const SECOND_MS = 1_000;
const MINUTE_S = 60;
const HOUR_S = 60 * MINUTE_S;
const DAY_S = 24 * HOUR_S;
const DIGITS = 2;

const pad = (value: number) => String(value).padStart(DIGITS, "0");

const split = (seconds: number, unit: number, part: number) => [
    Math.floor(seconds / unit),
    Math.floor((seconds % unit) / part),
];

export function formatDuration(ms: number): string {
    const seconds = Math.max(0, Math.ceil(ms / SECOND_MS));
    if (seconds >= DAY_S) {
        const [days, hours] = split(seconds, DAY_S, HOUR_S);
        return `${days}d ${hours}h`;
    }
    if (seconds >= HOUR_S) {
        const [hours, minutes] = split(seconds, HOUR_S, MINUTE_S);
        return `${hours}h ${pad(minutes)}m`;
    }
    const [minutes, rest] = split(seconds, MINUTE_S, 1);
    return `${minutes}:${pad(rest)}`;
}
