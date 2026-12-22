import type { Clock } from "@/packages/application/clock";
import type { Logger } from "@/packages/application/logger";
import type { Timer } from "@/packages/infrastructure/deferred-command/timer";
import type {
    ApprovedAuction,
    AuctionChange,
    ConfirmedBid,
    AuctionJournal,
    BidOutcome,
    JournalBid,
    ResumedAuction,
} from "../../application/auction-journal";
import { BIDDING_LOG_EVENTS } from "../../application/bidding.log-events";

type RivalBid = { value: number; bidderId: number; at: string };
type Outcome = "won" | "lost" | "left" | "cancelled" | "not_joined";

type AuctionRecord = Omit<ApprovedAuction, "itemName"> & {
    itemName?: string;
    resumed?: boolean;
    startedAt: number;
    endsAtMs?: number;
    bids: JournalBid[];
    rivalBids: RivalBid[];
    highestBid?: number;
    highestBidderId?: number;
};

const SECONDS_EPOCH_LIMIT = 1e12;
const MS_PER_SECOND = 1000;
const MAX_RIVAL_BIDS = 100;

export class AuctionJournalLoggingAdapter implements AuctionJournal {
    static readonly FINISH_GRACE_MS = 10_000;
    static readonly UNJOINED_AFTER_MS = 300_000;
    private readonly records = new Map<number, AuctionRecord>();

    constructor(
        private readonly logger: Logger,
        private readonly timer: Timer,
        private readonly clock: Clock,
    ) {}

    approved(auction: ApprovedAuction): void {
        if (this.records.has(auction.auctionId)) return;
        this.records.set(auction.auctionId, { ...auction, startedAt: this.clock.now(), bids: [], rivalBids: [] });
        this.checkIn(auction.auctionId, AuctionJournalLoggingAdapter.UNJOINED_AFTER_MS);
    }

    resumed({ auctionId, accountId, maxBid, endsAt, highestBid, bidderId }: ResumedAuction): void {
        if (this.records.has(auctionId)) return;
        const startedAt = this.clock.now();
        const record = { auctionId, accountId, maxBid, resumed: true, startedAt, bids: [], rivalBids: [] };
        this.records.set(auctionId, record);
        this.noteHighest(record, highestBid, bidderId);
        this.noteEnd(record, endsAt);
    }

    bid(bid: JournalBid): void {
        const record = this.records.get(bid.auctionId);
        if (!record) return;
        record.bids.push(bid);
        if (bid.outcome === "placed") this.noteHighest(record, bid.highestBid, bid.bidderId);
        this.noteEnd(record, bid.endsAt);
    }

    confirmed(bid: ConfirmedBid): void {
        const record = this.records.get(bid.auctionId);
        if (!record) return;
        const unknown = record.bids.findLast((noted) => noted.value === bid.value && noted.outcome === "failed");
        if (unknown) unknown.outcome = "placed";
        this.noteHighest(record, bid.value, bid.bidderId);
        this.noteEnd(record, bid.endsAt);
    }

    changed(change: AuctionChange): void {
        const record = this.records.get(change.auctionId);
        if (!record) return;
        if (change.bidderId !== record.accountId) this.noteRival(record, change);
        this.noteHighest(record, change.value, change.bidderId);
        this.noteEnd(record, change.endsAt);
    }

    left(auctionId: number, reason: string): void {
        const record = this.records.get(auctionId);
        if (record) this.finish(record, "left", reason);
    }

    cancelled(auctionId: number): void {
        const record = this.records.get(auctionId);
        if (record) this.finish(record, "cancelled");
    }

    private checkIn(auctionId: number, delayMs: number): void {
        this.timer.defer(() => this.check(auctionId), Math.max(0, delayMs));
    }

    private check(auctionId: number): void {
        const record = this.records.get(auctionId);
        if (!record) return;
        if (record.endsAtMs === undefined) return this.finish(record, "not_joined");
        const remainingMs = record.endsAtMs + AuctionJournalLoggingAdapter.FINISH_GRACE_MS - this.clock.now();
        if (remainingMs > 0) return this.checkIn(auctionId, remainingMs);
        this.finish(record, record.highestBidderId === record.accountId ? "won" : "lost");
    }

    private noteRival(record: AuctionRecord, change: AuctionChange): void {
        if (record.rivalBids.length >= MAX_RIVAL_BIDS) return;
        const at = new Date(this.clock.now()).toISOString();
        record.rivalBids.push({ value: change.value, bidderId: change.bidderId, at });
    }

    private noteHighest(record: AuctionRecord, value?: number, bidderId?: number): void {
        if (value === undefined || value < (record.highestBid ?? value)) return;
        record.highestBid = value;
        record.highestBidderId = bidderId;
    }

    private noteEnd(record: AuctionRecord, endsAt?: number): void {
        if (!endsAt) return;
        const endsAtMs = endsAt < SECONDS_EPOCH_LIMIT ? endsAt * MS_PER_SECOND : endsAt;
        if (record.endsAtMs !== undefined && endsAtMs <= record.endsAtMs) return;
        record.endsAtMs = endsAtMs;
        this.checkIn(record.auctionId, endsAtMs + AuctionJournalLoggingAdapter.FINISH_GRACE_MS - this.clock.now());
    }

    private finish(record: AuctionRecord, outcome: Outcome, leftReason?: string): void {
        this.records.delete(record.auctionId);
        this.logger.info(BIDDING_LOG_EVENTS.AUCTION_FINISHED, {
            accountId: record.accountId,
            depositId: record.auctionId,
            itemName: record.itemName,
            maxBid: record.maxBid,
            outcome,
            ...(record.resumed && { resumed: true }),
            ...(leftReason && { leftReason }),
            bids: this.summarizeBids(record.bids),
            bidLatenciesMs: record.bids.map((bid) => bid.latencyMs),
            rivalBids: record.rivalBids,
            highestBid: record.highestBid,
            durationMs: this.clock.now() - record.startedAt,
        });
    }

    private summarizeBids(bids: JournalBid[]) {
        return {
            count: bids.length,
            values: bids.map((bid) => bid.value),
            placed: this.countBids(bids, "placed"),
            rejected: this.countBids(bids, "rejected"),
            failed: this.countBids(bids, "failed"),
        };
    }

    private countBids(bids: JournalBid[], outcome: BidOutcome): number {
        return bids.filter((bid) => bid.outcome === outcome).length;
    }
}
