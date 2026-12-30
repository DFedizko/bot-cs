import type { LoggedEntry } from "../activity/activity-entry";

const MINUTE_MS = 60_000;

export const countRecentLines = (lines: ReadonlyArray<LoggedEntry>, now: number): number =>
    lines.filter(({ at }) => now - at < MINUTE_MS).length;
