import type { ActivityState } from "../activity/activity-state";
import type { AuctionAction } from "../auction-action";
import type { Moment } from "./moment";

export type StreamLink =
    | { status: "connecting" }
    | { status: "returning"; since: number }
    | { status: "open" }
    | { status: "lost"; since: number; attempt: number };

export type PlayingMotion = { entryId: string; itemId: string; action: AuctionAction; endsAt: number };

export type LivePage = {
    activity: ActivityState | null;
    link: StreamLink;
    moments: ReadonlyArray<Moment>;
    playing: PlayingMotion | null;
    news: string;
    newsCount: number;
};
