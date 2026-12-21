const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;

export const MOCK_BUCKET_SIZES = [
    { upToMs: 2 * DAY_MS, size: "hour", labelLength: 13, suffix: ":00" },
    { upToMs: 92 * DAY_MS, size: "day", labelLength: 10, suffix: "" },
    { upToMs: 731 * DAY_MS, size: "month", labelLength: 7, suffix: "" },
    { upToMs: Number.POSITIVE_INFINITY, size: "year", labelLength: 4, suffix: "" },
] as const;
