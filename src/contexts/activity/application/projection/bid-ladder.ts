export type Bidder = "us" | "other";
export type LadderBid = { priceCents: number; by: Bidder; at: number };
export type BidLadder = { bids: readonly LadderBid[]; total: number; ours: number };

export const LADDER_LIMIT = 30;
export const EMPTY_LADDER: BidLadder = { bids: [], total: 0, ours: 0 };

const isNew = ({ bids }: BidLadder, { priceCents }: LadderBid): boolean =>
    bids.every((known) => known.priceCents !== priceCents) &&
    (bids.length < LADDER_LIMIT || priceCents > (bids[0]?.priceCents ?? 0));

export const addBid = (ladder: BidLadder, bid: LadderBid, reportedTotal: number | null): BidLadder => {
    const total = Math.max(ladder.total, reportedTotal ?? 0);
    if (!isNew(ladder, bid)) return { ...ladder, total };
    const bids = [...ladder.bids, bid].toSorted((lower, higher) => lower.priceCents - higher.priceCents);
    return {
        bids: bids.slice(-LADDER_LIMIT),
        total: Math.max(ladder.total + (reportedTotal === null ? 1 : 0), reportedTotal ?? 0, bids.length),
        ours: ladder.ours + (bid.by === "us" ? 1 : 0),
    };
};
