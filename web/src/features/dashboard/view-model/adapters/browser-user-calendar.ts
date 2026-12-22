import type { WeekDay } from "../../model/week-day";
import type { UserCalendar } from "../ports/user-calendar";

type WeekInfo = { firstDay: number };
type LocaleWithWeek = Intl.Locale & { getWeekInfo?: () => WeekInfo; weekInfo?: WeekInfo };

export class BrowserUserCalendar implements UserCalendar {
    static readonly DAYS_PER_WEEK = 7;
    static readonly MONDAY = 1;

    now(): Date {
        return new Date();
    }

    timeZone(): string {
        return Intl.DateTimeFormat().resolvedOptions().timeZone;
    }

    weekStartsOn(): WeekDay {
        const locale = new Intl.Locale(navigator.language) as LocaleWithWeek;
        const firstDay = locale.getWeekInfo?.().firstDay ?? locale.weekInfo?.firstDay ?? BrowserUserCalendar.MONDAY;
        return (firstDay % BrowserUserCalendar.DAYS_PER_WEEK) as WeekDay;
    }
}
