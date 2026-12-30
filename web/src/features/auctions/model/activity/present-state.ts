import type { LoggedEntry } from "./activity-entry";
import type { BiddingPause } from "../pause/bidding-pause";
import type { FinishedSkin } from "./finished-skin";
import type { SkinInProgress } from "./skin-in-progress";

export type Connection = { isConnected: boolean; since: number; attempt: number | null };
export type TodayTotals = { won: number; lost: number; left: number; sold: number; lostAndLeftSince: number };
export type QuietScreen = { lastMatchAt: number | null; checkedItems: number; checkedSince: number };

export type PresentState = {
    now: number;
    startedAt: number;
    connection: Connection | null;
    bidding: BiddingPause;
    skins: ReadonlyArray<SkinInProgress>;
    finished: ReadonlyArray<FinishedSkin>;
    today: TodayTotals;
    quiet: QuietScreen;
    entries: ReadonlyArray<LoggedEntry>;
};
