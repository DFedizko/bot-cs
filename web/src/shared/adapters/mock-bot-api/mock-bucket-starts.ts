const ONE = 1;
const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;
const MONTHS_PER_YEAR = 12;

type BucketSize = "hour" | "day" | "month" | "year";

const STEPS: Readonly<Record<BucketSize, (start: Date) => Date>> = {
    hour: (start) => new Date(start.getTime() + HOUR_MS),
    day: (start) => new Date(start.getTime() + DAY_MS),
    month: (start) => new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + ONE)),
    year: (start) => new Date(Date.UTC(start.getUTCFullYear() + ONE, 0)),
};

const countOf = (size: BucketSize, from: Date, to: Date) => {
    if (size === "hour") return Math.floor((to.getTime() - from.getTime()) / HOUR_MS) + ONE;
    if (size === "day") return Math.floor((to.getTime() - from.getTime()) / DAY_MS) + ONE;
    const months =
        (to.getUTCFullYear() - from.getUTCFullYear()) * MONTHS_PER_YEAR + to.getUTCMonth() - from.getUTCMonth();
    return size === "month" ? months + ONE : to.getUTCFullYear() - from.getUTCFullYear() + ONE;
};

export function mockBucketStarts(size: BucketSize, from: number, to: number): Array<string> {
    const first = new Date(from);
    return Array.from({ length: countOf(size, first, new Date(to)) })
        .reduce<Array<Date>>(
            (starts) => [...starts, starts.length === 0 ? first : STEPS[size](starts[starts.length - ONE])],
            [],
        )
        .map((start) => start.toISOString());
}
