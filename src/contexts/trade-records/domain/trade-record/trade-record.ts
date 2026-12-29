import { EventSourcedAggregateRoot } from "@/packages/building-blocks/event-sourced-aggregate-root";
import { Fact } from "@/packages/building-blocks/fact";
import type { ItemDetails } from "@/contexts/shared-kernel/domain/item-details";
import { CoinCents } from "./coin-cents";
import { TradeRecordId } from "./trade-record-id";
import { ReplacedSale } from "./replaced-sale";
import { HasSpecialDetails } from "./has-special-details";
import { TradeRecordOpening, type ItemProps, type PurchaseProps } from "./trade-record-opening";
import { TradeRecordOrigin } from "./trade-record-origin";
import type { TradeRecordState } from "./trade-record-state";
import { DELIVERABLE_STATUSES, HELD_STATUSES, NEXT_STATUSES, TradeRecordStatus } from "./trade-record-status";
import { TradeRecordEvolution } from "./trade-record-evolution";
import { InvalidTradeRecordTransitionError } from "./errors/invalid-trade-record-transition.error";
import { FractionalBasisPointsError } from "./errors/fractional-basis-points.error";
import { TradeRecordNotOpenedError } from "./errors/trade-record-not-opened.error";
import type { TradeRecordEvent } from "./events/trade-record.event";
import { TradeRecordOpenedEvent, type TradeRecordOpenedPayload } from "./events/trade-record-opened.event";
import { TradeRecordAboveReferenceReportedEvent } from "./events/trade-record-above-reference-reported.event";
import { TradeRecordItemDescribedEvent } from "./events/trade-record-item-described.event";
import { TradeRecordReceivingStartedEvent } from "./events/trade-record-receiving-started.event";
import { TradeRecordReceivedEvent } from "./events/trade-record-received.event";
import { TradeRecordLockEndReportedEvent } from "./events/trade-record-lock-end-reported.event";
import { TradeRecordUnlockedEvent } from "./events/trade-record-unlocked.event";
import { TradeRecordListedEvent } from "./events/trade-record-listed.event";
import { TradeRecordRelistedEvent } from "./events/trade-record-relisted.event";
import { TradeRecordListingCancelledEvent } from "./events/trade-record-listing-cancelled.event";
import { TradeRecordSoldEvent } from "./events/trade-record-sold.event";
import { TradeRecordDeliveredEvent } from "./events/trade-record-delivered.event";
import { TradeRecordReversalWindowStartedEvent } from "./events/trade-record-reversal-window-started.event";
import { TradeRecordCreditedEvent } from "./events/trade-record-credited.event";
import { TradeRecordReversedEvent } from "./events/trade-record-reversed.event";
import { TradeRecordCancelledEvent } from "./events/trade-record-cancelled.event";
import { TradeRecordDisputedEvent } from "./events/trade-record-disputed.event";
import { TradeRecordCostSetEvent } from "./events/trade-record-cost-set.event";
import { TradeRecordNotesWrittenEvent } from "./events/trade-record-notes-written.event";

export type ListingProps = {
    depositId: number;
    assetId: string;
    listedCents: number;
    listedReferenceCents: number | null;
};

export type TradeRecordPrimitives = TradeRecordState & { id: string; version: number };

export class TradeRecord extends EventSourcedAggregateRoot<TradeRecordId, TradeRecordEvent> {
    static readonly UNLOCKED_BY_LISTING = "unlocked";
    static readonly DISPUTED_BY_DELIVERY = "disputed";
    private state!: TradeRecordState;
    private readonly factKeys = new Set<string>();

    private constructor(id: TradeRecordId) {
        super(id);
    }

    static open(purchase: PurchaseProps, fact: Fact): TradeRecord {
        return TradeRecord.begin(fact, TradeRecordOpening.ofPurchase(purchase, TradeRecordOrigin.BOT));
    }

    static openByHand(purchase: PurchaseProps, fact: Fact): TradeRecord {
        return TradeRecord.begin(fact, TradeRecordOpening.ofPurchase(purchase, TradeRecordOrigin.MANUAL));
    }

    static discover(item: ItemProps, fact: Fact): TradeRecord {
        return TradeRecord.begin(fact, TradeRecordOpening.ofUnseenPurchase(item));
    }

    static fromHistory(id: TradeRecordId, history: readonly TradeRecordEvent[]): TradeRecord {
        if (!(history[0] instanceof TradeRecordOpenedEvent)) throw new TradeRecordNotOpenedError(id.getValue());
        const record = new TradeRecord(id);
        record.rehydrate(history);
        return record;
    }

    getId(): TradeRecordId {
        return this.id;
    }

    getStatus(): TradeRecordStatus {
        return this.state.status;
    }

    hasRecorded(fact: Fact): boolean {
        return this.factKeys.has(fact.getKey());
    }

    toPrimitives(): TradeRecordPrimitives {
        return { ...this.state, id: this.id.getValue(), version: this.getVersion() };
    }

    reportAboveReference(fact: Fact, aboveReferenceBps: number): void {
        if (this.hasRecorded(fact)) return;
        if (!Number.isInteger(aboveReferenceBps))
            throw new FractionalBasisPointsError("above reference at purchase", aboveReferenceBps);
        const reported = { factKey: fact.getKey(), aboveRecommendedBps: aboveReferenceBps };
        this.recordThat(new TradeRecordAboveReferenceReportedEvent(this.id, reported, fact.getAt().getValue()));
    }

    describeItem(fact: Fact, details: ItemDetails): void {
        if (this.hasRecorded(fact) || !new HasSpecialDetails().isSatisfiedBy(details)) return;
        const described = { factKey: fact.getKey(), ...details };
        this.recordThat(new TradeRecordItemDescribedEvent(this.id, described, fact.getAt().getValue()));
    }

    startReceiving(fact: Fact): void {
        this.transition(fact, TradeRecordStatus.RECEIVING, () => {
            return new TradeRecordReceivingStartedEvent(this.id, { factKey: fact.getKey() }, fact.getAt().getValue());
        });
    }

    receive(fact: Fact, tradeLockEndsAt: number | null): void {
        this.transition(fact, TradeRecordStatus.TRADE_LOCKED, () => {
            return new TradeRecordReceivedEvent(
                this.id,
                { factKey: fact.getKey(), tradeLockEndsAt },
                fact.getAt().getValue(),
            );
        });
    }

    reportTradeLockEnd(fact: Fact, tradeLockEndsAt: number): void {
        if (this.hasRecorded(fact) || !this.isTradeLocked()) return;
        const reported = { factKey: fact.getKey(), tradeLockEndsAt };
        this.recordThat(new TradeRecordLockEndReportedEvent(this.id, reported, fact.getAt().getValue()));
    }

    unlock(fact: Fact): void {
        if (!this.isTradeLocked()) return;
        this.recordThat(new TradeRecordUnlockedEvent(this.id, { factKey: fact.getKey() }, fact.getAt().getValue()));
    }

    list(fact: Fact, reported: ListingProps): void {
        if (this.hasRecorded(fact)) return;
        CoinCents.require("listed price", reported.listedCents);
        const listing = { ...reported, listedReferenceCents: CoinCents.knownOrNull(reported.listedReferenceCents) };
        if (this.isListedOn(listing.depositId)) return this.relist(fact, listing);
        if (this.hasMovedOnFrom(listing.depositId)) return;
        this.unlock(this.unlockBefore(fact));
        if (ReplacedSale.isReplacedBy(fact, this.state))
            this.cancelListing(ReplacedSale.endingAt(fact, this.state), ReplacedSale.ENDED);
        this.transition(fact, TradeRecordStatus.LISTED, () => {
            return new TradeRecordListedEvent(this.id, { factKey: fact.getKey(), ...listing }, fact.getAt().getValue());
        });
    }

    cancelListing(fact: Fact, reason: string): void {
        if (this.hasListingEnded() || this.isLostToTheBuyer()) return;
        if (this.wasDelivered()) return this.dispute(fact);
        this.transition(fact, TradeRecordStatus.TRADABLE, () => {
            return new TradeRecordListingCancelledEvent(
                this.id,
                { factKey: fact.getKey(), reason },
                fact.getAt().getValue(),
            );
        });
    }

    sell(fact: Fact, reportedCents: number | null, referenceCents: number | null): void {
        const saleCents = reportedCents ?? this.state.listedCents ?? CoinCents.NONE;
        CoinCents.require("sale price", saleCents);
        const sale = { saleCents, saleReferenceCents: CoinCents.knownOrNull(referenceCents) };
        this.transition(fact, TradeRecordStatus.SOLD, () => {
            return new TradeRecordSoldEvent(this.id, { factKey: fact.getKey(), ...sale }, fact.getAt().getValue());
        });
    }

    deliver(fact: Fact): void {
        if (this.hasRecorded(fact)) return;
        const hadEnded = this.hasListingEnded();
        this.stayInAny(fact, hadEnded ? [TradeRecordStatus.TRADABLE] : DELIVERABLE_STATUSES, () => {
            return new TradeRecordDeliveredEvent(this.id, { factKey: fact.getKey() }, fact.getAt().getValue());
        });
        if (hadEnded) this.recordThat(this.disputedBy(fact.derive(TradeRecord.DISPUTED_BY_DELIVERY)));
    }

    startReversalWindow(fact: Fact, endsAt: number | null): void {
        this.transition(fact, TradeRecordStatus.REVERSIBLE, () => {
            return new TradeRecordReversalWindowStartedEvent(
                this.id,
                { factKey: fact.getKey(), endsAt },
                fact.getAt().getValue(),
            );
        });
    }

    credit(fact: Fact, reportedCents: number | null): void {
        const creditedCents = reportedCents ?? this.state.saleCents ?? CoinCents.NONE;
        CoinCents.require("credited coins", creditedCents);
        this.transition(fact, TradeRecordStatus.CREDITED, () => {
            return new TradeRecordCreditedEvent(
                this.id,
                { factKey: fact.getKey(), creditedCents },
                fact.getAt().getValue(),
            );
        });
    }

    reverse(fact: Fact): void {
        this.transition(fact, TradeRecordStatus.REVERSED, () => {
            return new TradeRecordReversedEvent(this.id, { factKey: fact.getKey() }, fact.getAt().getValue());
        });
    }

    reversePurchase(fact: Fact): void {
        if (this.hasRecorded(fact)) return;
        if (!HELD_STATUSES.includes(this.state.status))
            throw new InvalidTradeRecordTransitionError(this.state.status, TradeRecordStatus.REVERSED, fact.getKey());
        this.recordThat(new TradeRecordReversedEvent(this.id, { factKey: fact.getKey() }, fact.getAt().getValue()));
    }

    cancel(fact: Fact): void {
        this.transition(fact, TradeRecordStatus.CANCELLED, () => {
            return new TradeRecordCancelledEvent(this.id, { factKey: fact.getKey() }, fact.getAt().getValue());
        });
    }

    dispute(fact: Fact): void {
        this.transition(fact, TradeRecordStatus.DISPUTED, () => this.disputedBy(fact));
    }

    setCost(fact: Fact, purchaseCents: number): void {
        if (this.hasRecorded(fact)) return;
        CoinCents.require("purchase cost", purchaseCents);
        this.recordThat(
            new TradeRecordCostSetEvent(this.id, { factKey: fact.getKey(), purchaseCents }, fact.getAt().getValue()),
        );
    }

    writeNotes(fact: Fact, notes: string): void {
        if (this.hasRecorded(fact)) return;
        this.recordThat(
            new TradeRecordNotesWrittenEvent(this.id, { factKey: fact.getKey(), notes }, fact.getAt().getValue()),
        );
    }

    protected apply(event: TradeRecordEvent): void {
        this.state =
            event instanceof TradeRecordOpenedEvent
                ? TradeRecordEvolution.begin(event, event.getOccurredAt())
                : TradeRecordEvolution.evolve(this.state, event);
        this.factKeys.add(event.getFactKey());
    }

    private static begin(fact: Fact, opening: Omit<TradeRecordOpenedPayload, "factKey">): TradeRecord {
        const record = new TradeRecord(TradeRecordId.create());
        record.recordThat(
            new TradeRecordOpenedEvent(record.id, { factKey: fact.getKey(), ...opening }, fact.getAt().getValue()),
        );
        return record;
    }

    private transition(fact: Fact, next: TradeRecordStatus, decide: () => TradeRecordEvent): void {
        if (this.hasRecorded(fact)) return;
        if (!NEXT_STATUSES[this.state.status].includes(next))
            throw new InvalidTradeRecordTransitionError(this.state.status, next, fact.getKey());
        this.recordThat(decide());
    }

    private isTradeLocked(): boolean {
        return this.state.status === TradeRecordStatus.TRADE_LOCKED;
    }

    private unlockBefore(listing: Fact): Fact {
        const listedAt = listing.getAt().getValue();
        const at = Math.min(this.state.tradeLockEndsAt ?? listedAt, listedAt);
        return Fact.of({ key: listing.derive(TradeRecord.UNLOCKED_BY_LISTING).getKey(), at });
    }

    private isListedOn(depositId: number): boolean {
        return this.state.status === TradeRecordStatus.LISTED && this.state.depositId === depositId;
    }

    private relist(fact: Fact, { listedCents, listedReferenceCents }: ListingProps): void {
        if (listedCents === this.state.listedCents) return;
        this.stayIn(fact, TradeRecordStatus.LISTED, () => {
            return new TradeRecordRelistedEvent(
                this.id,
                { factKey: fact.getKey(), listedCents, listedReferenceCents },
                fact.getAt().getValue(),
            );
        });
    }

    private stayIn(fact: Fact, status: TradeRecordStatus, decide: () => TradeRecordEvent): void {
        this.stayInAny(fact, [status], decide);
    }

    private stayInAny(fact: Fact, statuses: readonly TradeRecordStatus[], decide: () => TradeRecordEvent): void {
        if (this.hasRecorded(fact)) return;
        if (!statuses.includes(this.state.status))
            throw new InvalidTradeRecordTransitionError(this.state.status, statuses[0], fact.getKey());
        this.recordThat(decide());
    }

    private hasListingEnded(): boolean {
        return this.state.status === TradeRecordStatus.TRADABLE && this.state.depositId !== null;
    }

    private isLostToTheBuyer(): boolean {
        return this.state.status === TradeRecordStatus.DISPUTED && this.wasDelivered();
    }

    private wasDelivered(): boolean {
        return this.state.deliveredAt !== null;
    }

    private disputedBy(fact: Fact): TradeRecordDisputedEvent {
        return new TradeRecordDisputedEvent(this.id, { factKey: fact.getKey() }, fact.getAt().getValue());
    }

    private hasMovedOnFrom(depositId: number): boolean {
        return this.state.depositId === depositId && this.state.status !== TradeRecordStatus.LISTED;
    }
}
