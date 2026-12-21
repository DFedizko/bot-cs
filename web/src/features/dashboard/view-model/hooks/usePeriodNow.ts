import { useState } from "react";
import type { DashboardSearch } from "../../model/dashboard-search";
import type { UserCalendar } from "../ports/user-calendar";

const keyOf = ({ period, from, to }: DashboardSearch) => [period, from, to].join("|");

export function usePeriodNow(search: DashboardSearch, calendar: UserCalendar): Date {
    const key = keyOf(search);
    const [anchor, setAnchor] = useState(() => ({ key, now: calendar.now() }));
    if (anchor.key === key) return anchor.now;
    const next = { key, now: calendar.now() };
    setAnchor(next);
    return next.now;
}
