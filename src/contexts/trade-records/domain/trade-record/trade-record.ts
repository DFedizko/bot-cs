import { EventSourcedAggregateRoot } from "@/packages/building-blocks/event-sourced-aggregate-root";
import type { Fact } from "./fact";
import { TradeRecordId } from "./trade-record-id";
import { TradeRecordOrigin } from "./trade-record-origin";
import type { TradeRecordState } from "./trade-record-state";
import { NEXT_STATUSES, TradeRecordStatus } from "./trade-record-status";
import { TradeRecordEvolution } from "./trade-record-evolution";
import { InvalidTradeRecordTransitionError } from "./errors/invalid-trade-record-transition.error";
import { NegativeCentsError } from "./errors/negative-cents.error";
import { TradeRecordNotOpenedError } from "./errors/trade-record-not-opened.error";
import type { TradeRecordEvent } from "./events/trade-record.event";
import { TradeRecordOpenedEvent, type TradeRecordOpenedPayload } from "./events/trade-record-opened.event";
import { TradeRecordReceivingStartedEvent } from "./events/trade-record-receiving-started.event";
import { TradeRecordReceivedEvent } from "./events/trade-record-received.event";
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

type ItemProps = { accountId: number; marketHashName: string; wearFloat: number | null };

export type PurchaseProps = ItemProps & {
    purchaseId: number;
    purchaseCents: number;
    recommendedCents: number | null;
};

export type ListingProps = { depositId: number; assetId: string; listedCents: number };

export type TradeRecordPrimitives = TradeRecordState & { id: string; version: number };

export class TradeRecord extends EventSourcedAggregateRoot<TradeRecordId, TradeRecordEvent> {
    static readonly UNLOCKED_BY_LISTING = "unlocked";
    private static readonly NO_CENTS = 0;
    private static readonly DELIVERABLE = [
        TradeRecordStatus.SOLD,
        TradeRecordStatus.REVERSIBLE,
        TradeRecordStatus.CREDITED,
        TradeRecordStatus.REVERSED,
        TradeRecordStatus.DISPUTED,
    ];
    private state!: TradeRecordState;
    private readonly factKeys = new Set<string>();

    private constructor(id: TradeRecordId) {
        super(id);
    }

    static open(purchase: PurchaseProps, fact: Fact): TradeRecord {
        TradeRecord.requireCents("purchase cost", purchase.purchaseCents);
        return TradeRecord.begin(fact, { ...purchase, origin: TradeRecordOrigin.BOT });
    }

    static discover(item: ItemProps, fact: Fact): TradeRecord {
        return TradeRecord.begin(fact, {
            ...item,
            origin: TradeRecordOrigin.UNKNOWN,
            purchaseId: null,
            purchaseCents: null,
            recommendedCents: null,
        });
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
        return this.factKeys.has(fact.key);
    }

    toPrimitives(): TradeRecordPrimitives {
        return { ...this.state, id: this.id.getValue(), version: this.getVersion() };
    }

    startReceiving(fact: Fact): void {
        this.transition(fact, TradeRecordStatus.RECEIVING, () => {
            return new TradeRecordReceivingStartedEvent(this.id, { factKey: fact.key }, fact.at);
        });
    }

    receive(fact: Fact, tradeLockEndsAt: number | null): void {
        this.transition(fact, TradeRecordStatus.TRADE_LOCKED, () => {
            return new TradeRecordReceivedEvent(this.id, { factKey: fact.key, tradeLockEndsAt }, fact.at);
        });
    }

    unlock(fact: Fact): void {
        this.transition(fact, TradeRecordStatus.TRADABLE, () => {
            return new TradeRecordUnlockedEvent(this.id, { factKey: fact.key }, fact.at);
        });
    }

    list(fact: Fact, listing: ListingProps): void {
        if (this.hasRecorded(fact)) return;
        TradeRecord.requireCents("listed price", listing.listedCents);
        if (this.isListedOn(listing.depositId)) return this.relist(fact, listing.listedCents);
        if (this.hasMovedOnFrom(listing.depositId)) return;
        if (this.state.status === TradeRecordStatus.TRADE_LOCKED)
            this.unlock(fact.derive(TradeRecord.UNLOCKED_BY_LISTING));
        this.transition(fact, TradeRecordStatus.LISTED, () => {
            return new TradeRecordListedEvent(this.id, { factKey: fact.key, ...listing }, fact.at);
        });
    }

    cancelListing(fact: Fact, reason: string): void {
        if (this.hasListingEnded()) return;
        this.transition(fact, TradeRecordStatus.TRADABLE, () => {
            return new TradeRecordListingCancelledEvent(this.id, { factKey: fact.key, reason }, fact.at);
        });
    }

    sell(fact: Fact, reportedCents: number | null): void {
        const saleCents = reportedCents ?? this.state.listedCents ?? TradeRecord.NO_CENTS;
        TradeRecord.requireCents("sale price", saleCents);
        this.transition(fact, TradeRecordStatus.SOLD, () => {
            return new TradeRecordSoldEvent(this.id, { factKey: fact.key, saleCents }, fact.at);
        });
    }

    deliver(fact: Fact): void {
        this.stayInAny(fact, TradeRecord.DELIVERABLE, () => {
            return new TradeRecordDeliveredEvent(this.id, { factKey: fact.key }, fact.at);
        });
    }

    startReversalWindow(fact: Fact, endsAt: number | null): void {
        this.transition(fact, TradeRecordStatus.REVERSIBLE, () => {
            return new TradeRecordReversalWindowStartedEvent(this.id, { factKey: fact.key, endsAt }, fact.at);
        });
    }

    credit(fact: Fact, reportedCents: number | null): void {
        const creditedCents = reportedCents ?? this.state.saleCents ?? TradeRecord.NO_CENTS;
        TradeRecord.requireCents("credited coins", creditedCents);
        this.transition(fact, TradeRecordStatus.CREDITED, () => {
            return new TradeRecordCreditedEvent(this.id, { factKey: fact.key, creditedCents }, fact.at);
        });
    }

    reverse(fact: Fact): void {
        this.transition(fact, TradeRecordStatus.REVERSED, () => {
            return new TradeRecordReversedEvent(this.id, { factKey: fact.key }, fact.at);
        });
    }

    cancel(fact: Fact): void {
        this.transition(fact, TradeRecordStatus.CANCELLED, () => {
            return new TradeRecordCancelledEvent(this.id, { factKey: fact.key }, fact.at);
        });
    }

    dispute(fact: Fact): void {
        this.transition(fact, TradeRecordStatus.DISPUTED, () => {
            return new TradeRecordDisputedEvent(this.id, { factKey: fact.key }, fact.at);
        });
    }

    setCost(fact: Fact, purchaseCents: number): void {
        if (this.hasRecorded(fact)) return;
        TradeRecord.requireCents("purchase cost", purchaseCents);
        this.recordThat(new TradeRecordCostSetEvent(this.id, { factKey: fact.key, purchaseCents }, fact.at));
    }

    writeNotes(fact: Fact, notes: string): void {
        if (this.hasRecorded(fact)) return;
        this.recordThat(new TradeRecordNotesWrittenEvent(this.id, { factKey: fact.key, notes }, fact.at));
    }

    protected apply(event: TradeRecordEvent): void {
        this.state =
            event instanceof TradeRecordOpenedEvent
                ? TradeRecordEvolution.begin(event, event.getOccurredAt())
                : TradeRecordEvolution.evolve(this.state, event);
        this.factKeys.add(event.getFactKey());
    }

    private static requireCents(field: string, cents: number): void {
        if (!Number.isInteger(cents) || cents < 0) throw new NegativeCentsError(field, cents);
    }

    private static begin(fact: Fact, opening: Omit<TradeRecordOpenedPayload, "factKey">): TradeRecord {
        const record = new TradeRecord(TradeRecordId.create());
        record.recordThat(new TradeRecordOpenedEvent(record.id, { factKey: fact.key, ...opening }, fact.at));
        return record;
    }

    private transition(fact: Fact, next: TradeRecordStatus, decide: () => TradeRecordEvent): void {
        if (this.hasRecorded(fact)) return;
        if (!NEXT_STATUSES[this.state.status].includes(next))
            throw new InvalidTradeRecordTransitionError(this.state.status, next, fact.key);
        this.recordThat(decide());
    }

    private isListedOn(depositId: number): boolean {
        return this.state.status === TradeRecordStatus.LISTED && this.state.depositId === depositId;
    }

    private relist(fact: Fact, listedCents: number): void {
        if (listedCents === this.state.listedCents) return;
        this.stayIn(fact, TradeRecordStatus.LISTED, () => {
            return new TradeRecordRelistedEvent(this.id, { factKey: fact.key, listedCents }, fact.at);
        });
    }

    private stayIn(fact: Fact, status: TradeRecordStatus, decide: () => TradeRecordEvent): void {
        this.stayInAny(fact, [status], decide);
    }

    private stayInAny(fact: Fact, statuses: TradeRecordStatus[], decide: () => TradeRecordEvent): void {
        if (this.hasRecorded(fact)) return;
        if (!statuses.includes(this.state.status))
            throw new InvalidTradeRecordTransitionError(this.state.status, statuses[0], fact.key);
        this.recordThat(decide());
    }

    private hasListingEnded(): boolean {
        return this.state.status === TradeRecordStatus.TRADABLE && this.state.depositId !== null;
    }

    private hasMovedOnFrom(depositId: number): boolean {
        return this.state.depositId === depositId && this.state.status !== TradeRecordStatus.LISTED;
    }
}
