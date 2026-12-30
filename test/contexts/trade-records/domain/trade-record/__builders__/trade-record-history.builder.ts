import { TradeRecord } from "@/contexts/trade-records/domain/trade-record/trade-record";
import { TradeRecordId } from "@/contexts/trade-records/domain/trade-record/trade-record-id";
import { Fact } from "@/packages/building-blocks/fact";
import { TradeRecordOrigin } from "@/contexts/trade-records/domain/trade-record/trade-record-origin";
import type { TradeRecordEvent } from "@/contexts/trade-records/domain/trade-record/events/trade-record.event";
import {
    TradeRecordOpenedEvent,
    type TradeRecordOpenedPayload,
} from "@/contexts/trade-records/domain/trade-record/events/trade-record-opened.event";
import { TradeRecordReceivingStartedEvent } from "@/contexts/trade-records/domain/trade-record/events/trade-record-receiving-started.event";
import { TradeRecordReceivedEvent } from "@/contexts/trade-records/domain/trade-record/events/trade-record-received.event";
import { TradeRecordUnlockedEvent } from "@/contexts/trade-records/domain/trade-record/events/trade-record-unlocked.event";
import { TradeRecordListedEvent } from "@/contexts/trade-records/domain/trade-record/events/trade-record-listed.event";
import { TradeRecordSoldEvent } from "@/contexts/trade-records/domain/trade-record/events/trade-record-sold.event";
import { TradeRecordDeliveredEvent } from "@/contexts/trade-records/domain/trade-record/events/trade-record-delivered.event";
import { TradeRecordReversalWindowStartedEvent } from "@/contexts/trade-records/domain/trade-record/events/trade-record-reversal-window-started.event";
import { TradeRecordCreditedEvent } from "@/contexts/trade-records/domain/trade-record/events/trade-record-credited.event";

const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;

export const RECORD_ID = TradeRecordId.restore("0193a0a0-0000-7000-8000-000000000001");
export const ACCOUNT_ID = 303119;
export const MARKET_HASH_NAME = "AK-47 | Redline (Field-Tested)";
export const WEAR_FLOAT = 0.2531;
export const PURCHASE_ID = 900000017;
export const DEPOSIT_ID = 900000001;
export const BOUGHT_DEPOSIT_ID = 900000005;
export const ASSET_ID = "90000000101";
export const PURCHASE_CENTS = 1000;
export const REFERENCE_CENTS = 1050;
export const LISTED_CENTS = 1200;
export const SALE_CENTS = 1200;
export const CREDITED_CENTS = 1150;
export const LISTED_REFERENCE_CENTS = 1080;
export const SALE_REFERENCE_CENTS = 1130;

export const BOUGHT_AT = Date.parse("2026-12-01T10:00:00.000Z");
export const SENT_AT = BOUGHT_AT + HOUR_MS;
export const RECEIVED_AT = BOUGHT_AT + 2 * HOUR_MS;
export const TRADE_LOCK_ENDS_AT = RECEIVED_AT + 7 * DAY_MS;
export const UNLOCKED_AT = TRADE_LOCK_ENDS_AT;
export const LISTED_AT = UNLOCKED_AT + HOUR_MS;
export const SOLD_AT = LISTED_AT + 3 * HOUR_MS;
export const DELIVERED_AT = SOLD_AT + HOUR_MS;
export const REVERSIBLE_AT = DELIVERED_AT;
export const REVERSAL_WINDOW_ENDS_AT = REVERSIBLE_AT + 7 * DAY_MS;
export const CREDITED_AT = REVERSAL_WINDOW_ENDS_AT;
export const LATER = CREDITED_AT + DAY_MS;

export const fact = (key: string, at: number = LATER): Fact => Fact.of({ key, at });

export const opened = (overrides: Partial<TradeRecordOpenedPayload> = {}): TradeRecordOpenedEvent =>
    new TradeRecordOpenedEvent(
        RECORD_ID,
        {
            factKey: `purchase:${PURCHASE_ID}:opened`,
            accountId: ACCOUNT_ID,
            marketHashName: MARKET_HASH_NAME,
            wearFloat: WEAR_FLOAT,
            origin: TradeRecordOrigin.BOT,
            purchaseId: PURCHASE_ID,
            purchaseCents: PURCHASE_CENTS,
            purchaseReferenceCents: REFERENCE_CENTS,
            ...overrides,
        },
        BOUGHT_AT,
    );

const receivingStarted = () =>
    new TradeRecordReceivingStartedEvent(RECORD_ID, { factKey: `purchase:${PURCHASE_ID}:receiving` }, SENT_AT);
const received = () =>
    new TradeRecordReceivedEvent(
        RECORD_ID,
        { factKey: `purchase:${PURCHASE_ID}:received`, tradeLockEndsAt: TRADE_LOCK_ENDS_AT, steamOfferId: null },
        RECEIVED_AT,
    );
const unlocked = () => new TradeRecordUnlockedEvent(RECORD_ID, { factKey: "unlocked" }, UNLOCKED_AT);
const listed = () =>
    new TradeRecordListedEvent(
        RECORD_ID,
        {
            factKey: `deposit:${DEPOSIT_ID}:listed:${LISTED_CENTS}`,
            depositId: DEPOSIT_ID,
            assetId: ASSET_ID,
            listedCents: LISTED_CENTS,
            listedReferenceCents: LISTED_REFERENCE_CENTS,
        },
        LISTED_AT,
    );
const sold = () =>
    new TradeRecordSoldEvent(
        RECORD_ID,
        { factKey: `deposit:${DEPOSIT_ID}:sold`, saleCents: SALE_CENTS, saleReferenceCents: SALE_REFERENCE_CENTS },
        SOLD_AT,
    );
const delivered = () =>
    new TradeRecordDeliveredEvent(RECORD_ID, { factKey: `deposit:${DEPOSIT_ID}:delivered` }, DELIVERED_AT);
const reversalWindowStarted = () =>
    new TradeRecordReversalWindowStartedEvent(
        RECORD_ID,
        { factKey: `deposit:${DEPOSIT_ID}:reversible`, endsAt: REVERSAL_WINDOW_ENDS_AT },
        REVERSIBLE_AT,
    );
const credited = () =>
    new TradeRecordCreditedEvent(
        RECORD_ID,
        { factKey: `deposit:${DEPOSIT_ID}:credited`, creditedCents: CREDITED_CENTS },
        CREDITED_AT,
    );

const bought = (): TradeRecordEvent[] => [opened()];
const receiving = (): TradeRecordEvent[] => [...bought(), receivingStarted()];
const tradeLocked = (): TradeRecordEvent[] => [...receiving(), received()];
const tradable = (): TradeRecordEvent[] => [...tradeLocked(), unlocked()];
const onSale = (): TradeRecordEvent[] => [...tradable(), listed()];
const soldItem = (): TradeRecordEvent[] => [...onSale(), sold()];
const reversible = (): TradeRecordEvent[] => [...soldItem(), delivered(), reversalWindowStarted()];
const fullCycle = (): TradeRecordEvent[] => [...reversible(), credited()];

export const HISTORY = {
    bought,
    receiving,
    tradeLocked,
    tradable,
    listed: onSale,
    sold: soldItem,
    reversible,
    credited: fullCycle,
};

export const given = (history: TradeRecordEvent[]): TradeRecord => TradeRecord.fromHistory(RECORD_ID, history);

export const recordedBy = (record: TradeRecord) =>
    record.pullDomainEvents().map((event) => ({
        name: event.name,
        payload: event.payload as Record<string, unknown>,
        at: event.getOccurredAt(),
    }));
