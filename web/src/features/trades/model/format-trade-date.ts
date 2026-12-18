const LOCALE = "en-US";
const DATE_FORMAT = new Intl.DateTimeFormat(LOCALE, { month: "short", day: "numeric", year: "numeric" });

export const formatTradeDate = (isoTime: string): string => DATE_FORMAT.format(new Date(isoTime));
