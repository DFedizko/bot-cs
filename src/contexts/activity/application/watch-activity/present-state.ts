import type { ActivitySnapshot } from "../activity-log";
import type { ActivityState, OutcomeResult } from "../projection/activity-state";
import type { PresentState, QuietScreen, TodayTotals } from "./watch-activity.response";

const HOUR_MS = 3_600_000;
const MINUTE_MS = 60_000;
const DAY_FORMAT = "en-CA";

const totalsOf = ({ outcomes }: ActivityState, startedAt: number, now: number, timeZone: string): TodayTotals => {
    const days = new Intl.DateTimeFormat(DAY_FORMAT, { timeZone });
    const today = outcomes.filter(({ at }) => days.format(at) === days.format(now));
    const count = (wanted: OutcomeResult) => today.filter(({ result }) => result === wanted).length;
    return {
        won: count("won"),
        lost: count("lost"),
        left: count("left"),
        sold: count("sold"),
        lostAndLeftSince: startedAt,
    };
};

const quietOf = ({ checked, lastMatchAt }: ActivityState, startedAt: number, now: number): QuietScreen => {
    const hourAgo = now - HOUR_MS;
    const lastHour = checked.filter(({ minute }) => minute * MINUTE_MS > hourAgo);
    const checkedItems = lastHour.reduce((total, { count }) => total + count, 0);
    return { lastMatchAt, checkedItems, checkedSince: Math.max(startedAt, hourAgo) };
};

export const presentState = (snapshot: ActivitySnapshot, now: number, timeZone: string): PresentState => {
    const { state, startedAt, latest } = snapshot;
    const { connection, skins, finished } = state;
    return {
        now,
        startedAt,
        connection,
        skins,
        finished,
        today: totalsOf(state, startedAt, now, timeZone),
        quiet: quietOf(state, startedAt, now),
        entries: latest.map(({ id, entry }) => ({ id, ...entry })),
    };
};
