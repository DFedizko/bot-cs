const MINUTE_MS = 60_000;
const MINUTES_PER_HOUR = 60;
const HOURS_PER_DAY = 24;
const NONE = 0;
const FIRST_PART = 0;
const DAY_UNIT = "d";
const HOUR_UNIT = "h";
const MINUTE_UNIT = "m";
const PART_SEPARATOR = " ";

const joinParts = (parts: ReadonlyArray<[number, string]>) =>
    parts
        .filter(([amount], index) => index === FIRST_PART || amount > NONE)
        .map(([amount, unit]) => `${amount}${unit}`)
        .join(PART_SEPARATOR);

export function formatCycleTime(cycleTimeMs: number): string {
    const minutes = Math.floor(cycleTimeMs / MINUTE_MS);
    const hours = Math.floor(minutes / MINUTES_PER_HOUR);
    const days = Math.floor(hours / HOURS_PER_DAY);
    if (days > NONE)
        return joinParts([
            [days, DAY_UNIT],
            [hours % HOURS_PER_DAY, HOUR_UNIT],
        ]);
    if (hours > NONE)
        return joinParts([
            [hours, HOUR_UNIT],
            [minutes % MINUTES_PER_HOUR, MINUTE_UNIT],
        ]);
    return joinParts([[minutes, MINUTE_UNIT]]);
}
