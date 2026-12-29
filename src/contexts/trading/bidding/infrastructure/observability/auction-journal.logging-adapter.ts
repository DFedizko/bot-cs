import { AuctionChangedEvent } from "@/contexts/shared-kernel/events/auction-changed.event";
import { AuctionEndedEvent, type AuctionOutcome } from "@/contexts/shared-kernel/events/auction-ended.event";
import { BidAnsweredEvent, type BidAnsweredPayload } from "@/contexts/shared-kernel/events/bid-answered.event";
import type { Clock } from "@/packages/application/clock";
import type { Logger } from "@/packages/application/logger";
import type { Timer } from "@/packages/infrastructure/deferred-command/timer";
import type { Announcer } from "../../application/announcer";
import type {
    ApprovedAuction,
    AuctionChange,
    ConfirmedBid,
    AuctionJournal,
    BidOutcome,
    JournalBid,
    ResumedAuction,
    UnaffordableBid,
} from "../../application/auction-journal";
import { BIDDING_LOG_EVENTS } from "../../application/bidding.log-events";

type RivalBid = { value: number; bidderId: number; at: string };
type BidNews = Partial<BidAnsweredPayload> & Pick<BidAnsweredPayload, "outcome" | "priceCents">;

type AuctionRecord = Omit<ApprovedAuction, "itemName"> & {
    itemName?: string;
    resumed?: boolean;
    startedAt: number;
    endsAtMs?: number;
    bids: JournalBid[];
    rivalBids: RivalBid[];
    highestBid?: number;
    highestBidderId?: number;
    rivalKnownAt?: number;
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
        private readonly announcer: Announcer,
    ) {}

    approved(auction: ApprovedAuction): void {
        if (this.records.has(auction.auctionId)) return;
        this.records.set(auction.auctionId, { ...auction, startedAt: this.clock.now(), bids: [], rivalBids: [] });
        this.checkIn(auction.auctionId, AuctionJournalLoggingAdapter.UNJOINED_AFTER_MS);
    }

    resumed({ highestBid, bidderId, endsAt, numberOfBids, ...auction }: ResumedAuction): void {
        if (this.records.has(auction.auctionId)) return;
        const startedAt = this.clock.now();
        const record = { ...auction, resumed: true, startedAt, bids: [], rivalBids: [] };
        this.records.set(auction.auctionId, record);
        this.noteHighest(record, highestBid, bidderId);
        this.noteEnd(record, endsAt);
        this.announceChange(record, {
            auctionId: auction.auctionId,
            bidderId,
            value: highestBid,
            endsAt,
            numberOfBids,
        });
    }

    bid(bid: JournalBid): void {
        const record = this.records.get(bid.auctionId);
        if (!record) return;
        this.announceBid(record, this.newsOf(record, bid));
        record.bids.push(bid);
        if (bid.outcome === "placed") this.noteHighest(record, bid.highestBid, bid.bidderId);
        this.noteEnd(record, bid.endsAt);
    }

    unaffordable({ auctionId, value, available }: UnaffordableBid): void {
        const record = this.records.get(auctionId);
        if (!record) return;
        const refusal = { outcome: "refused", refusal: "low_balance" } as const;
        this.announceBid(record, { ...refusal, priceCents: value, availableCents: available });
    }

    confirmed(bid: ConfirmedBid): void {
        const record = this.records.get(bid.auctionId);
        if (!record) return;
        const unknown = record.bids.findLast((noted) => noted.value === bid.value && noted.outcome === "failed");
        if (unknown) unknown.outcome = "placed";
        this.noteHighest(record, bid.value, bid.bidderId);
        this.noteEnd(record, bid.endsAt);
        this.announceBid(record, { ...this.answerTo(record), priceCents: bid.value, endsAt: record.endsAtMs });
    }

    changed(change: AuctionChange): void {
        const record = this.records.get(change.auctionId);
        if (!record) return;
        if (change.bidderId !== record.accountId) this.noteRival(record, change);
        this.announceChange(record, change);
        this.noteHighest(record, change.value, change.bidderId);
        this.noteEnd(record, change.endsAt);
    }

    left(auctionId: number, reason: string): void {
        const record = this.records.get(auctionId);
        if (record) this.finish(record, "left", reason);
    }

    private newsOf(record: AuctionRecord, { value, outcome, endsAt, refusal = "refused" }: JournalBid): BidNews {
        if (outcome === "placed") return { ...this.answerTo(record), priceCents: value, endsAt: this.toMs(endsAt) };
        if (outcome === "failed") return { outcome: "unanswered", priceCents: value };
        if (refusal === "already_placed") record.rivalKnownAt ??= this.clock.now();
        return { outcome: "refused", priceCents: value, refusal };
    }

    private answerTo(record: AuctionRecord): Pick<BidAnsweredPayload, "outcome" | "respondedInMs"> {
        const { rivalKnownAt } = record;
        record.rivalKnownAt = undefined;
        return { outcome: "placed", respondedInMs: rivalKnownAt ? this.clock.now() - rivalKnownAt : null };
    }

    private announceBid(record: AuctionRecord, news: BidNews): void {
        const isCounterBid = this.countBids(record.bids, "placed") > 0;
        const unknown = { respondedInMs: null, refusal: null, availableCents: null };
        const endsAt = news.endsAt ?? null;
        this.announcer.announce(
            new BidAnsweredEvent({ ...this.identify(record), ...unknown, isCounterBid, ...news, endsAt }),
        );
    }

    private announceChange(record: AuctionRecord, change: AuctionChange): void {
        this.announcer.announce(
            new AuctionChangedEvent({
                ...this.identify(record),
                itemName: record.itemName ?? null,
                maxCents: record.maxBid,
                highestBidCents: change.value,
                leader: change.bidderId === record.accountId ? "us" : "other",
                numberOfBids: change.numberOfBids ?? null,
                endsAt: this.toMs(change.endsAt),
            }),
        );
    }

    private identify({ accountId, auctionId }: AuctionRecord) {
        return { accountId, itemId: auctionId, at: this.clock.now() };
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
        if (change.value > (record.highestBid ?? 0)) record.rivalKnownAt ??= this.clock.now();
        if (record.rivalBids.length >= MAX_RIVAL_BIDS) return;
        const at = new Date(this.clock.now()).toISOString();
        record.rivalBids.push({ value: change.value, bidderId: change.bidderId, at });
    }

    private noteHighest(record: AuctionRecord, value?: number, bidderId?: number): void {
        if (value === undefined) return;
        record.highestBid = value;
        record.highestBidderId = bidderId;
    }

    private noteEnd(record: AuctionRecord, endsAt?: number): void {
        if (!endsAt) return;
        const endsAtMs = this.toMs(endsAt);
        if (endsAtMs === record.endsAtMs) return;
        record.endsAtMs = endsAtMs;
        this.checkIn(record.auctionId, endsAtMs + AuctionJournalLoggingAdapter.FINISH_GRACE_MS - this.clock.now());
    }

    private toMs(time: number): number;
    private toMs(time?: number): number | undefined;
    private toMs(time?: number): number | undefined {
        return time !== undefined && time < SECONDS_EPOCH_LIMIT ? time * MS_PER_SECOND : time;
    }

    private finish(record: AuctionRecord, outcome: AuctionOutcome, leftReason?: string): void {
        this.records.delete(record.auctionId);
        this.announceEnd(record, outcome);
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

    private announceEnd(record: AuctionRecord, outcome: AuctionOutcome): void {
        const { highestBid: highestBidCents = null, maxBid: maxCents } = record;
        this.announcer.announce(
            new AuctionEndedEvent({ ...this.identify(record), outcome, highestBidCents, maxCents }),
        );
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
