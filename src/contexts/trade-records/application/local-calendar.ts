import type { LocalTime } from "./time-bucket";

type LocalTimePart = keyof LocalTime;

export class LocalCalendar {
    private static readonly LOCALE = "en-US";
    private static readonly NUMERIC = "numeric";
    private static readonly HOURS_FROM_ZERO = "h23";
    private static readonly PARTS: readonly LocalTimePart[] = ["year", "month", "day", "hour"];
    private readonly format: Intl.DateTimeFormat;

    constructor(timeZone: string) {
        this.format = new Intl.DateTimeFormat(LocalCalendar.LOCALE, {
            timeZone,
            year: LocalCalendar.NUMERIC,
            month: LocalCalendar.NUMERIC,
            day: LocalCalendar.NUMERIC,
            hour: LocalCalendar.NUMERIC,
            hourCycle: LocalCalendar.HOURS_FROM_ZERO,
        });
    }

    timeOf(instant: number): LocalTime {
        const parts = this.format.formatToParts(instant);
        const valueOf = (part: LocalTimePart) => Number(parts.find(({ type }) => type === part)?.value);
        return Object.fromEntries(LocalCalendar.PARTS.map((part) => [part, valueOf(part)])) as LocalTime;
    }
}
