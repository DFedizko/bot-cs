import type { Period } from "./period";

const LOCALE = "en-US";
const RANGE_SEPARATOR = " – ";
const DAY_AND_TIME_SEPARATOR = ", ";
const DAY_FORMAT = new Intl.DateTimeFormat(LOCALE, { month: "short", day: "numeric" });
const YEAR_DAY_FORMAT = new Intl.DateTimeFormat(LOCALE, { month: "short", day: "numeric", year: "numeric" });
const TIME_FORMAT = new Intl.DateTimeFormat(LOCALE, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

const formatInstant = (instant: Date, withYear: boolean) =>
    `${(withYear ? YEAR_DAY_FORMAT : DAY_FORMAT).format(instant)}${DAY_AND_TIME_SEPARATOR}${TIME_FORMAT.format(instant)}`;

export function formatPeriodRange({ from, to }: Period, now: Date): string {
    const withYear = from.getFullYear() !== now.getFullYear() || to.getFullYear() !== now.getFullYear();
    return `${formatInstant(from, withYear)}${RANGE_SEPARATOR}${formatInstant(to, withYear)}`;
}
