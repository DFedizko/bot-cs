const LOCALE = "en-US";
const DAY_FORMAT = new Intl.DateTimeFormat(LOCALE, { dateStyle: "medium" });
const TIME_FORMAT = new Intl.DateTimeFormat(LOCALE, { timeStyle: "medium" });

export const formatLockEnd = (endsAt: number): string => `${DAY_FORMAT.format(endsAt)}, ${TIME_FORMAT.format(endsAt)}`;
