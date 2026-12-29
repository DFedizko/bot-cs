export type Bidder = "us" | "other";
export type LadderBid = { priceCents: number; by: Bidder; at: number };
export type BidLadderPrimitives = { bids: readonly LadderBid[]; total: number; ours: number };

export class BidLadder {
    static readonly LIMIT = 30;
    static readonly EMPTY = new BidLadder([], 0, 0);

    private constructor(
        private readonly bids: readonly LadderBid[],
        private readonly total: number,
        private readonly ours: number,
    ) {}

    add(bid: LadderBid, reportedTotal: number | null): BidLadder {
        const total = Math.max(this.total, reportedTotal ?? 0);
        if (!this.isNew(bid)) return new BidLadder(this.bids, total, this.ours);
        const bids = [...this.bids, bid].toSorted((lower, higher) => lower.priceCents - higher.priceCents);
        const counted = reportedTotal === null ? this.total + 1 : total;
        const ours = bid.by === "us" ? this.ours + 1 : this.ours;
        return new BidLadder(bids.slice(-BidLadder.LIMIT), Math.max(counted, bids.length), ours);
    }

    highest(): LadderBid | null {
        return this.bids.at(-1) ?? null;
    }

    toPrimitives(): BidLadderPrimitives {
        return { bids: this.bids, total: this.total, ours: this.ours };
    }

    private isNew({ priceCents }: LadderBid): boolean {
        const [lowest] = this.bids;
        if (this.bids.some((known) => known.priceCents === priceCents)) return false;
        return this.bids.length < BidLadder.LIMIT || priceCents > (lowest?.priceCents ?? 0);
    }
}
