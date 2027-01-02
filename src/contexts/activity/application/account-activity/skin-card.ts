import type { ItemDetails, SellerRecord } from "@/contexts/shared-kernel/events/item-details";
import type { BidRefusal } from "@/contexts/shared-kernel/events/bid-answered.event";
import { BidLadder, type BidLadderPrimitives, type LadderBid } from "./bid-ladder";
import { DetailsFiller } from "./details-filler";
import { SkinStep, type SkinStage, type StepName } from "./skin-step";

export type ItemIdentity = { itemId: string; itemName: string | null };
export type MaxRule = { type: "percentage" | "value"; value: string | number };
export type RefusalReason = BidRefusal | "no_answer";
export type Refusal = { reason: RefusalReason; priceCents: number; availableCents: number | null };

type Approval = {
    openingPriceCents: number | null;
    recommendedPriceCents: number | null;
    maxCents: number | null;
    rule: MaxRule | null;
    seller: SellerRecord | null;
    details: ItemDetails | null;
};
type OurBid = { priceCents: number; at: number; respondedInMs: number | null; endsAt: number | null };
type AuctionNews = { bid: LadderBid; numberOfBids: number | null; maxCents: number; endsAt: number };
type TradeTerms = { priceCents: number | null; until: number | null };

export type SkinInProgress = ItemIdentity &
    Approval &
    TradeTerms & {
        stage: SkinStage;
        step: StepName;
        stepAt: number;
        firstSeenAt: number;
        endsAt: number | null;
        highestBid: LadderBid | null;
        ladder: BidLadderPrimitives;
        respondedInMs: number | null;
        refusal: Refusal | null;
    };

export class SkinCard {
    private static readonly MINUTE_MS = 60_000;
    private static readonly UNTOLD_END_MS = 10 * SkinCard.MINUTE_MS;
    private static readonly NOT_APPROVED: Approval = {
        openingPriceCents: null,
        recommendedPriceCents: null,
        maxCents: null,
        rule: null,
        seller: null,
        details: null,
    };
    private approval = SkinCard.NOT_APPROVED;
    private ladder = BidLadder.EMPTY;
    private terms: TradeTerms = { priceCents: null, until: null };
    private endsAt: number | null = null;
    private respondedInMs: number | null = null;
    private refusal: Refusal | null = null;
    private firstSeenAt: number;

    constructor(
        private item: ItemIdentity,
        private step: SkinStep,
    ) {
        this.firstSeenAt = step.at;
    }

    get itemName(): string | null {
        return this.item.itemName;
    }

    moveTo(step: SkinStep, itemName: string | null): void {
        this.item = { ...this.item, itemName: this.item.itemName ?? itemName };
        this.firstSeenAt = Math.min(this.firstSeenAt, step.at);
        if (step.follows(this.step)) this.step = step;
    }

    approve(approval: Approval, endsAt: number | null): void {
        this.approval = { ...approval, details: DetailsFiller.fill(approval.details, this.approval.details) };
        this.moveEnd(endsAt);
    }

    learn(details: ItemDetails | null): void {
        this.approval = { ...this.approval, details: DetailsFiller.fill(this.approval.details, details) };
    }

    placeBid({ priceCents, at, respondedInMs, endsAt }: OurBid): void {
        this.keepKnownLeader(priceCents);
        this.ladder = this.ladder.add({ priceCents, by: "us", at }, null);
        this.respondedInMs = respondedInMs ?? this.respondedInMs;
        this.refusal = null;
        this.moveEnd(endsAt);
    }

    refuseBid(refusal: Refusal): void {
        this.refusal = refusal;
    }

    followAuction({ bid, numberOfBids, maxCents, endsAt }: AuctionNews): void {
        this.ladder = this.ladder.add(bid, numberOfBids);
        this.approval = { ...this.approval, maxCents };
        this.moveEnd(endsAt);
    }

    win(priceCents: number | null): void {
        this.terms = { ...this.terms, priceCents };
    }

    agree({ priceCents, until }: TradeTerms): void {
        this.terms = { priceCents: priceCents ?? this.terms.priceCents, until: until ?? this.terms.until };
    }

    isPast(step: SkinStep): boolean {
        return step.isOfEarlierStageThan(this.step);
    }

    isAbandoned(now: number): boolean {
        if (this.step.stage !== "bidding") return false;
        if (this.endsAt !== null) return now - this.endsAt > SkinCard.UNTOLD_END_MS;
        return this.step.name === "approved" && now - this.firstSeenAt > SkinCard.MINUTE_MS;
    }

    toPrimitives(): SkinInProgress {
        return {
            ...this.item,
            stage: this.step.stage,
            step: this.step.name,
            stepAt: this.step.at,
            firstSeenAt: this.firstSeenAt,
            endsAt: this.endsAt,
            ...this.approval,
            highestBid: this.ladder.highest(),
            ladder: this.ladder.toPrimitives(),
            respondedInMs: this.respondedInMs,
            refusal: this.refusal,
            ...this.terms,
        };
    }

    private keepKnownLeader(ourBidCents: number): void {
        const highest = this.ladder.highest();
        if (this.step.name !== "bid_placed" || !highest || highest.priceCents < ourBidCents) return;
        this.step = this.step.renamed(highest.by === "us" ? "leading" : "outbid");
    }

    private moveEnd(reported: number | null): void {
        if (reported !== null) this.endsAt = Math.max(reported, this.endsAt ?? reported);
    }
}
