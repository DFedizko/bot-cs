import type { BucketSize } from "./bucket-size";

const LOCALE = "en-US";
const UTC = "UTC";
const DAY_AND_TIME_SEPARATOR = ", ";

type FormatInstant = (instant: Date) => string;

const formatOf =
    (options: Intl.DateTimeFormatOptions): FormatInstant =>
    (instant) =>
        new Intl.DateTimeFormat(LOCALE, { timeZone: UTC, hourCycle: "h23", ...options }).format(instant);

const formatTime = formatOf({ hour: "2-digit", minute: "2-digit" });
const formatDay = formatOf({ month: "short", day: "numeric" });

export type BucketFormat = { tick: FormatInstant; title: FormatInstant };

export const BUCKET_FORMATS: Readonly<Record<BucketSize, BucketFormat>> = {
    hour: {
        tick: formatTime,
        title: (instant) => `${formatDay(instant)}${DAY_AND_TIME_SEPARATOR}${formatTime(instant)}`,
    },
    day: { tick: formatDay, title: formatOf({ month: "short", day: "numeric", year: "numeric" }) },
    month: { tick: formatOf({ month: "short" }), title: formatOf({ month: "short", year: "numeric" }) },
    year: { tick: formatOf({ year: "numeric" }), title: formatOf({ year: "numeric" }) },
};
