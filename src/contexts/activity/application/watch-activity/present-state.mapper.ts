import type { BiddingState } from "../account-activity/account-activity";
import { CheckedItems, type CheckedMinute } from "../account-activity/checked-items";
import type { Outcome, OutcomeResult } from "../account-activity/outcomes";
import type { CompleteSnapshot } from "./details-completer";
import type { PresentState, QuietScreen, TodayTotals } from "./watch-activity.response";

export class PresentStateMapper {
    private static readonly HOUR_MS = 3_600_000;
    private static readonly DAY_FORMAT = "en-CA";

    static toPresentState(snapshot: CompleteSnapshot, now: number, timeZone: string): PresentState {
        const { startedAt, latest } = snapshot;
        const { connection, bidding, skins, finished, outcomes, checked, lastMatchAt } = snapshot.activity;
        return {
            now,
            startedAt,
            connection,
            bidding,
            skins,
            finished,
            today: { ...PresentStateMapper.countToday(outcomes, now, timeZone), lostAndLeftSince: startedAt },
            quiet: { lastMatchAt, ...PresentStateMapper.countChecked(bidding, checked, startedAt, now) },
            entries: latest.map(({ id, entry }) => ({ id, ...entry })),
        };
    }

    private static countToday(
        outcomes: readonly Outcome[],
        now: number,
        timeZone: string,
    ): Omit<TodayTotals, "lostAndLeftSince"> {
        const days = new Intl.DateTimeFormat(PresentStateMapper.DAY_FORMAT, { timeZone });
        const today = outcomes.filter(({ at }) => days.format(at) === days.format(now));
        const count = (wanted: OutcomeResult) => today.filter(({ result }) => result === wanted).length;
        return { won: count("won"), lost: count("lost"), left: count("left"), sold: count("sold") };
    }

    private static countChecked(
        { paused, since }: BiddingState,
        checked: readonly CheckedMinute[],
        startedAt: number,
        now: number,
    ): Omit<QuietScreen, "lastMatchAt"> {
        if (paused) return { checkedItems: 0, checkedSince: since ?? startedAt };
        return PresentStateMapper.countLastHour(checked, startedAt, now);
    }

    private static countLastHour(
        checked: readonly CheckedMinute[],
        startedAt: number,
        now: number,
    ): Omit<QuietScreen, "lastMatchAt"> {
        const hourAgo = now - PresentStateMapper.HOUR_MS;
        const lastHour = checked.filter(({ minute }) => minute * CheckedItems.MINUTE_MS > hourAgo);
        const checkedItems = lastHour.reduce((total, { count }) => total + count, 0);
        return { checkedItems, checkedSince: Math.max(startedAt, hourAgo) };
    }
}
