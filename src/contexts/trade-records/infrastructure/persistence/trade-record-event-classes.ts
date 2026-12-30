import type { TradeRecordId } from "../../domain/trade-record/trade-record-id";
import type { FactPayload, TradeRecordEvent } from "../../domain/trade-record/events/trade-record.event";
import { TradeRecordOpenedEvent } from "../../domain/trade-record/events/trade-record-opened.event";
import { TradeRecordAboveReferenceReportedEvent } from "../../domain/trade-record/events/trade-record-above-reference-reported.event";
import { TradeRecordItemDescribedEvent } from "../../domain/trade-record/events/trade-record-item-described.event";
import { TradeRecordItemInspectedEvent } from "../../domain/trade-record/events/trade-record-item-inspected.event";
import { TradeRecordReceivingStartedEvent } from "../../domain/trade-record/events/trade-record-receiving-started.event";
import { TradeRecordReceivedEvent } from "../../domain/trade-record/events/trade-record-received.event";
import { TradeRecordLockEndReportedEvent } from "../../domain/trade-record/events/trade-record-lock-end-reported.event";
import { TradeRecordUnlockedEvent } from "../../domain/trade-record/events/trade-record-unlocked.event";
import { TradeRecordListedEvent } from "../../domain/trade-record/events/trade-record-listed.event";
import { TradeRecordRelistedEvent } from "../../domain/trade-record/events/trade-record-relisted.event";
import { TradeRecordListingCancelledEvent } from "../../domain/trade-record/events/trade-record-listing-cancelled.event";
import { TradeRecordSoldEvent } from "../../domain/trade-record/events/trade-record-sold.event";
import { TradeRecordDeliveredEvent } from "../../domain/trade-record/events/trade-record-delivered.event";
import { TradeRecordReversalWindowStartedEvent } from "../../domain/trade-record/events/trade-record-reversal-window-started.event";
import { TradeRecordCreditedEvent } from "../../domain/trade-record/events/trade-record-credited.event";
import { TradeRecordReversedEvent } from "../../domain/trade-record/events/trade-record-reversed.event";
import { TradeRecordCancelledEvent } from "../../domain/trade-record/events/trade-record-cancelled.event";
import { TradeRecordDisputedEvent } from "../../domain/trade-record/events/trade-record-disputed.event";
import { TradeRecordCostSetEvent } from "../../domain/trade-record/events/trade-record-cost-set.event";
import { TradeRecordNotesWrittenEvent } from "../../domain/trade-record/events/trade-record-notes-written.event";

export type TradeRecordEventClass = {
    readonly EVENT_NAME: string;
    new (id: TradeRecordId, payload: never, occurredAt: number): TradeRecordEvent<FactPayload>;
};

const CLASSES: readonly TradeRecordEventClass[] = [
    TradeRecordOpenedEvent,
    TradeRecordAboveReferenceReportedEvent,
    TradeRecordItemDescribedEvent,
    TradeRecordItemInspectedEvent,
    TradeRecordReceivingStartedEvent,
    TradeRecordReceivedEvent,
    TradeRecordLockEndReportedEvent,
    TradeRecordUnlockedEvent,
    TradeRecordListedEvent,
    TradeRecordRelistedEvent,
    TradeRecordListingCancelledEvent,
    TradeRecordSoldEvent,
    TradeRecordDeliveredEvent,
    TradeRecordReversalWindowStartedEvent,
    TradeRecordCreditedEvent,
    TradeRecordReversedEvent,
    TradeRecordCancelledEvent,
    TradeRecordDisputedEvent,
    TradeRecordCostSetEvent,
    TradeRecordNotesWrittenEvent,
];

export const TRADE_RECORD_EVENT_CLASSES: ReadonlyMap<string, TradeRecordEventClass> = new Map(
    CLASSES.map((eventClass) => [eventClass.EVENT_NAME, eventClass]),
);
