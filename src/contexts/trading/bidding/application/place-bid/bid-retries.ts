import type { PlaceBidCommand } from "./place-bid.command";

export const PostponeReason = { BLOCKED: "blocked", LOCKED: "locked" } as const;
export type PostponeReason = (typeof PostponeReason)[keyof typeof PostponeReason];

export interface BidRetries {
    schedule(bid: PlaceBidCommand, reason: PostponeReason): void;
}
