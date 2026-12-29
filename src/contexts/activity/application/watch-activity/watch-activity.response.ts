import type { ActivityEntry } from "../activity-entry";
import type { Connection, FinishedSkin, SkinInProgress } from "../projection/activity-state";

export type TodayTotals = { won: number; lost: number; left: number; sold: number; lostAndLeftSince: number };
export type QuietScreen = { lastMatchAt: number | null; checkedItems: number; checkedSince: number };

export type PresentState = {
    now: number;
    startedAt: number;
    connection: Connection | null;
    skins: readonly SkinInProgress[];
    finished: readonly FinishedSkin[];
    today: TodayTotals;
    quiet: QuietScreen;
    entries: readonly (ActivityEntry & { id: string })[];
};

export type ActivityMessage =
    | { id: string; name: "state"; data: PresentState }
    | { id: string; name: ActivityEntry["kind"]; data: ActivityEntry };

export type WatchActivityResponse = { messages: AsyncIterable<ActivityMessage> };
