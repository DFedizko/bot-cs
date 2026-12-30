import type { ItemDetails } from "@/contexts/shared-kernel/domain/item-details";
import type { ItemInspection } from "@/contexts/shared-kernel/domain/item-inspection";
import { TradeRecordOrigin } from "./trade-record-origin";
import type { TradeRecordState } from "./trade-record-state";
import { TradeRecordStatus } from "./trade-record-status";
import { UnknownTradeRecordEventError } from "./errors/unknown-trade-record-event.error";
import type { TradeRecordEvent } from "./events/trade-record.event";
import type { TradeRecordOpenedEvent } from "./events/trade-record-opened.event";
import { TradeRecordAboveReferenceReportedEvent } from "./events/trade-record-above-reference-reported.event";
import { TradeRecordItemDescribedEvent } from "./events/trade-record-item-described.event";
import { TradeRecordItemInspectedEvent } from "./events/trade-record-item-inspected.event";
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

type Evolve<TEvent extends TradeRecordEvent> = (state: TradeRecordState, event: TEvent, at: number) => TradeRecordState;

const NO_SALE = {
    saleCents: null,
    saleReferenceCents: null,
    soldAt: null,
    deliveredAt: null,
    reversibleAt: null,
    reversalWindowEndsAt: null,
};

const NOT_DESCRIBED: ItemDetails = {
    fadePercentage: null,
    bluePercentage: null,
    stickers: null,
    charms: null,
    phase: null,
};

const NOT_INSPECTED: ItemInspection = { patternNumber: null, fullFloat: null, paintIndex: null };

export class TradeRecordEvolution {
    private static readonly STEPS: Record<string, Evolve<never>> = {
        [TradeRecordAboveReferenceReportedEvent.EVENT_NAME]: (
            state,
            { payload }: TradeRecordAboveReferenceReportedEvent,
        ) => ({ ...state, aboveReferenceBps: payload.aboveRecommendedBps }),
        [TradeRecordItemDescribedEvent.EVENT_NAME]: (state, { payload }: TradeRecordItemDescribedEvent) => ({
            ...state,
            fadePercentage: payload.fadePercentage,
            bluePercentage: payload.bluePercentage,
            stickers: payload.stickers,
            charms: payload.charms,
            phase: payload.phase,
        }),
        [TradeRecordItemInspectedEvent.EVENT_NAME]: (state, { payload }: TradeRecordItemInspectedEvent) => ({
            ...state,
            patternNumber: payload.patternNumber,
            fullFloat: payload.fullFloat,
            paintIndex: payload.paintIndex,
        }),
        [TradeRecordReceivingStartedEvent.EVENT_NAME]: (state) => ({ ...state, status: TradeRecordStatus.RECEIVING }),
        [TradeRecordReceivedEvent.EVENT_NAME]: (state, event: TradeRecordReceivedEvent, at) => ({
            ...state,
            status: TradeRecordStatus.TRADE_LOCKED,
            receivedAt: at,
            tradeLockEndsAt: event.payload.tradeLockEndsAt,
            steamOfferId: event.payload.steamOfferId,
        }),
        [TradeRecordLockEndReportedEvent.EVENT_NAME]: (state, { payload }: TradeRecordLockEndReportedEvent) => ({
            ...state,
            tradeLockEndsAt: payload.tradeLockEndsAt,
        }),
        [TradeRecordUnlockedEvent.EVENT_NAME]: (state, _event, at) => ({
            ...state,
            status: TradeRecordStatus.TRADABLE,
            unlockedAt: at,
        }),
        [TradeRecordListedEvent.EVENT_NAME]: (state, { payload }: TradeRecordListedEvent, at) => ({
            ...state,
            ...NO_SALE,
            status: TradeRecordStatus.LISTED,
            depositId: payload.depositId,
            assetId: payload.assetId,
            listedCents: payload.listedCents,
            listedReferenceCents: payload.listedReferenceCents,
            listedAt: at,
        }),
        [TradeRecordRelistedEvent.EVENT_NAME]: (state, { payload }: TradeRecordRelistedEvent) => ({
            ...state,
            listedCents: payload.listedCents,
            listedReferenceCents: payload.listedReferenceCents,
        }),
        [TradeRecordListingCancelledEvent.EVENT_NAME]: (state) => ({
            ...state,
            ...NO_SALE,
            status: TradeRecordStatus.TRADABLE,
        }),
        [TradeRecordSoldEvent.EVENT_NAME]: (state, { payload }: TradeRecordSoldEvent, at) => ({
            ...state,
            status: TradeRecordStatus.SOLD,
            saleCents: payload.saleCents,
            saleReferenceCents: payload.saleReferenceCents,
            soldAt: at,
        }),
        [TradeRecordDeliveredEvent.EVENT_NAME]: (state, _event, at) => ({ ...state, deliveredAt: at }),
        [TradeRecordReversalWindowStartedEvent.EVENT_NAME]: (
            state,
            { payload }: TradeRecordReversalWindowStartedEvent,
            at,
        ) => ({
            ...state,
            status: TradeRecordStatus.REVERSIBLE,
            reversibleAt: at,
            reversalWindowEndsAt: payload.endsAt,
        }),
        [TradeRecordCreditedEvent.EVENT_NAME]: (state, { payload }: TradeRecordCreditedEvent, at) => ({
            ...state,
            status: TradeRecordStatus.CREDITED,
            creditedCents: payload.creditedCents,
            creditedAt: at,
        }),
        [TradeRecordReversedEvent.EVENT_NAME]: (state, _event, at) =>
            TradeRecordEvolution.end(state, TradeRecordStatus.REVERSED, at),
        [TradeRecordCancelledEvent.EVENT_NAME]: (state, _event, at) =>
            TradeRecordEvolution.end(state, TradeRecordStatus.CANCELLED, at),
        [TradeRecordDisputedEvent.EVENT_NAME]: (state, _event, at) =>
            TradeRecordEvolution.end(state, TradeRecordStatus.DISPUTED, at),
        [TradeRecordCostSetEvent.EVENT_NAME]: (state, { payload }: TradeRecordCostSetEvent) => ({
            ...state,
            purchaseCents: payload.purchaseCents,
        }),
        [TradeRecordNotesWrittenEvent.EVENT_NAME]: (state, { payload }: TradeRecordNotesWrittenEvent) => ({
            ...state,
            notes: payload.notes,
        }),
    };

    static begin({ payload }: TradeRecordOpenedEvent, at: number): TradeRecordState {
        const seenBought = payload.origin !== TradeRecordOrigin.UNKNOWN;
        return {
            accountId: payload.accountId,
            marketHashName: payload.marketHashName,
            wearFloat: payload.wearFloat,
            ...NOT_DESCRIBED,
            ...NOT_INSPECTED,
            origin: payload.origin,
            status: seenBought ? TradeRecordStatus.BOUGHT : TradeRecordStatus.TRADABLE,
            purchaseId: payload.purchaseId,
            assetId: null,
            depositId: null,
            purchaseCents: payload.purchaseCents,
            purchaseReferenceCents: payload.purchaseReferenceCents,
            aboveReferenceBps: null,
            listedCents: null,
            listedReferenceCents: null,
            ...NO_SALE,
            creditedCents: null,
            boughtAt: seenBought ? at : null,
            receivedAt: null,
            steamOfferId: null,
            tradeLockEndsAt: null,
            unlockedAt: null,
            listedAt: null,
            creditedAt: null,
            endedAt: null,
            notes: null,
        };
    }

    static evolve(state: TradeRecordState, event: TradeRecordEvent): TradeRecordState {
        const step = TradeRecordEvolution.STEPS[event.name] as Evolve<TradeRecordEvent> | undefined;
        if (!step) throw new UnknownTradeRecordEventError(event.name);
        return step(state, event, event.getOccurredAt());
    }

    private static end(state: TradeRecordState, status: TradeRecordStatus, at: number): TradeRecordState {
        return { ...state, status, endedAt: at };
    }
}
