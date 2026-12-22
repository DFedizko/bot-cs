import type { UserCalendar, WeekDay } from "@/features/dashboard";

export const FAKE_NOW = "2026-12-21T15:30:00-03:00";
export const FAKE_TIME_ZONE = "America/Sao_Paulo";
const SUNDAY: WeekDay = 0;

export type FakeCalendarOptions = { now?: string | (() => string); weekStartsOn?: WeekDay };

export const createFakeUserCalendar = ({
    now = FAKE_NOW,
    weekStartsOn = SUNDAY,
}: FakeCalendarOptions = {}): UserCalendar => ({
    now: () => new Date(typeof now === "function" ? now() : now),
    timeZone: () => FAKE_TIME_ZONE,
    weekStartsOn: () => weekStartsOn,
});
