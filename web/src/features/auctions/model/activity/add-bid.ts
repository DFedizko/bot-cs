import type { BidLadder, LadderBid } from "./skin-in-progress";

const LADDER_LIMIT = 30;

const isNewBid = ({ bids }: BidLadder, { priceCents }: LadderBid) => {
    if (bids.some((known) => known.priceCents === priceCents)) return false;
    return bids.length < LADDER_LIMIT || priceCents > bids[0].priceCents;
};

export function addBid(ladder: BidLadder, bid: LadderBid, reportedTotal: number | null): BidLadder {
    const total = Math.max(ladder.total, reportedTotal ?? 0);
    if (!isNewBid(ladder, bid)) return { ...ladder, total };
    const bids = [...ladder.bids, bid].sort((lower, higher) => lower.priceCents - higher.priceCents);
    const counted = reportedTotal === null ? ladder.total + 1 : total;
    return {
        bids: bids.slice(-LADDER_LIMIT),
        total: Math.max(counted, bids.length),
        ours: bid.by === "us" ? ladder.ours + 1 : ladder.ours,
    };
}
