import { definePort } from "@/shared/lib/define-port";
import type { WeekDay } from "../../model/week-day";

const USER_CALENDAR_PORT = "UserCalendar";

export interface UserCalendar {
    now: () => Date;
    timeZone: () => string;
    weekStartsOn: () => WeekDay;
}

export const { Provider: UserCalendarProvider, usePort: useUserCalendar } =
    definePort<UserCalendar>(USER_CALENDAR_PORT);
