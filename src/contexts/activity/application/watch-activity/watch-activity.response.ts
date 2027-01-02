import type { ItemDetails } from "@/contexts/shared-kernel/events/item-details";
import type { BiddingState, Connection } from "../account-activity/account-activity";
import type { FinishedSkin } from "../account-activity/finished-skins";
import type { SkinInProgress } from "../account-activity/skin-card";
import type { ActivityEntry } from "./activity-entry";

type ActivityKind = ActivityEntry["kind"];
type WithDetails<TEntry> = TEntry extends { itemId: string } ? TEntry & { details: ItemDetails | null } : TEntry;
export type ShownEntry = WithDetails<ActivityEntry>;
export type ShownLoggedEntry = { id: string; entry: ShownEntry };
export type ShownSkin = Omit<SkinInProgress, "step"> & { step: ActivityKind };
export type ShownFinishedSkin = Omit<FinishedSkin, "result"> & { result: ActivityKind };
export type TodayTotals = { won: number; lost: number; left: number; sold: number; lostAndLeftSince: number };
export type QuietScreen = { lastMatchAt: number | null; checkedItems: number; checkedSince: number };

export type PresentState = {
    now: number;
    startedAt: number;
    connection: Connection | null;
    bidding: BiddingState;
    skins: readonly ShownSkin[];
    finished: readonly ShownFinishedSkin[];
    today: TodayTotals;
    quiet: QuietScreen;
    entries: readonly (ShownEntry & { id: string })[];
};

export type WatchActivityResponse = {
    present: { id: string; state: PresentState } | null;
    live: AsyncIterableIterator<ShownLoggedEntry>;
};
