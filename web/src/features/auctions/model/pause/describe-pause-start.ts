import { formatClockTime } from "../card/format-clock-time";

const PAUSED = "Bidding paused";
const DAY = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });

export function describePauseStart(since: number | null, now: number): string {
    if (since === null) return PAUSED;
    const day = DAY.format(since) === DAY.format(now) ? "" : `${DAY.format(since)}, `;
    return `${PAUSED} since ${day}${formatClockTime(since)}`;
}
