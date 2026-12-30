import type { TradeRecord } from "@/contexts/trade-records/domain/trade-record/trade-record";
import type { TradeRecordEvent } from "@/contexts/trade-records/domain/trade-record/events/trade-record.event";
import { TradeRecordStatus } from "@/contexts/trade-records/domain/trade-record/trade-record-status";
import {
    ASSET_ID,
    CREDITED_CENTS,
    DEPOSIT_ID,
    fact,
    given,
    HISTORY,
    LATER,
    LISTED_CENTS,
    LISTED_REFERENCE_CENTS,
    recordedBy,
    REVERSAL_WINDOW_ENDS_AT,
    SALE_CENTS,
    SALE_REFERENCE_CENTS,
    TRADE_LOCK_ENDS_AT,
} from "./__builders__/trade-record-history.builder";

type Transition = {
    when: string;
    history: () => TradeRecordEvent[];
    act: (record: TradeRecord) => void;
    status: TradeRecordStatus;
    event: string;
    payload: Record<string, unknown>;
};

const NEW_PRICE_CENTS = 1100;
const NEW_REFERENCE_CENTS = 1060;
const NEW_DEPOSIT_ID = 900000013;

const TRANSITIONS: Transition[] = [
    {
        when: "the seller starts sending a bought item",
        history: HISTORY.bought,
        act: (record) => record.startReceiving(fact("receiving")),
        status: TradeRecordStatus.RECEIVING,
        event: "trade_record.receiving_started",
        payload: { factKey: "receiving" },
    },
    {
        when: "an item on its way is received",
        history: HISTORY.receiving,
        act: (record) => record.receive(fact("received"), TRADE_LOCK_ENDS_AT),
        status: TradeRecordStatus.TRADE_LOCKED,
        event: "trade_record.received",
        payload: { factKey: "received", tradeLockEndsAt: TRADE_LOCK_ENDS_AT, steamOfferId: null },
    },
    {
        when: "a bought item is received before we saw it on its way",
        history: HISTORY.bought,
        act: (record) => record.receive(fact("received"), null),
        status: TradeRecordStatus.TRADE_LOCKED,
        event: "trade_record.received",
        payload: { factKey: "received", tradeLockEndsAt: null, steamOfferId: null },
    },
    {
        when: "the trade lock of a received item ends",
        history: HISTORY.tradeLocked,
        act: (record) => record.unlock(fact("unlocked")),
        status: TradeRecordStatus.TRADABLE,
        event: "trade_record.unlocked",
        payload: { factKey: "unlocked" },
    },
    {
        when: "a tradable item is listed",
        history: HISTORY.tradable,
        act: (record) =>
            record.list(fact("listed"), {
                depositId: DEPOSIT_ID,
                assetId: ASSET_ID,
                listedCents: LISTED_CENTS,
                listedReferenceCents: LISTED_REFERENCE_CENTS,
            }),
        status: TradeRecordStatus.LISTED,
        event: "trade_record.listed",
        payload: {
            factKey: "listed",
            depositId: DEPOSIT_ID,
            assetId: ASSET_ID,
            listedCents: LISTED_CENTS,
            listedReferenceCents: LISTED_REFERENCE_CENTS,
        },
    },
    {
        when: "a listed item gets a new price on the same deposit",
        history: HISTORY.listed,
        act: (record) =>
            record.list(fact("relisted"), {
                depositId: DEPOSIT_ID,
                assetId: ASSET_ID,
                listedCents: NEW_PRICE_CENTS,
                listedReferenceCents: NEW_REFERENCE_CENTS,
            }),
        status: TradeRecordStatus.LISTED,
        event: "trade_record.relisted",
        payload: { factKey: "relisted", listedCents: NEW_PRICE_CENTS, listedReferenceCents: NEW_REFERENCE_CENTS },
    },
    {
        when: "the listing of an item is cancelled",
        history: HISTORY.listed,
        act: (record) => record.cancelListing(fact("cancelled"), "cancelled"),
        status: TradeRecordStatus.TRADABLE,
        event: "trade_record.listing_cancelled",
        payload: { factKey: "cancelled", reason: "cancelled" },
    },
    {
        when: "a sold item comes back because its trade timed out",
        history: HISTORY.sold,
        act: (record) => record.cancelListing(fact("timed out"), "timed_out"),
        status: TradeRecordStatus.TRADABLE,
        event: "trade_record.listing_cancelled",
        payload: { factKey: "timed out", reason: "timed_out" },
    },
    {
        when: "a listed item is sold",
        history: HISTORY.listed,
        act: (record) => record.sell(fact("sold"), SALE_CENTS, SALE_REFERENCE_CENTS),
        status: TradeRecordStatus.SOLD,
        event: "trade_record.sold",
        payload: { factKey: "sold", saleCents: SALE_CENTS, saleReferenceCents: SALE_REFERENCE_CENTS },
    },
    {
        when: "the buyer accepts the offer of a sold item",
        history: HISTORY.sold,
        act: (record) => record.deliver(fact("delivered")),
        status: TradeRecordStatus.SOLD,
        event: "trade_record.delivered",
        payload: { factKey: "delivered" },
    },
    {
        when: "the buyer's acceptance is seen after the sale became reversible",
        history: HISTORY.reversible,
        act: (record) => record.deliver(fact("delivered")),
        status: TradeRecordStatus.REVERSIBLE,
        event: "trade_record.delivered",
        payload: { factKey: "delivered" },
    },
    {
        when: "the buyer's acceptance is seen after the sale was credited",
        history: HISTORY.credited,
        act: (record) => record.deliver(fact("delivered")),
        status: TradeRecordStatus.CREDITED,
        event: "trade_record.delivered",
        payload: { factKey: "delivered" },
    },
    {
        when: "the reversal window of a sold item starts",
        history: HISTORY.sold,
        act: (record) => record.startReversalWindow(fact("reversible"), REVERSAL_WINDOW_ENDS_AT),
        status: TradeRecordStatus.REVERSIBLE,
        event: "trade_record.reversal_window_started",
        payload: { factKey: "reversible", endsAt: REVERSAL_WINDOW_ENDS_AT },
    },
    {
        when: "a reversible sale is credited",
        history: HISTORY.reversible,
        act: (record) => record.credit(fact("credited"), CREDITED_CENTS),
        status: TradeRecordStatus.CREDITED,
        event: "trade_record.credited",
        payload: { factKey: "credited", creditedCents: CREDITED_CENTS },
    },
    {
        when: "a sale is credited before we saw its reversal window",
        history: HISTORY.sold,
        act: (record) => record.credit(fact("credited"), CREDITED_CENTS),
        status: TradeRecordStatus.CREDITED,
        event: "trade_record.credited",
        payload: { factKey: "credited", creditedCents: CREDITED_CENTS },
    },
    {
        when: "the buyer reverses a reversible sale",
        history: HISTORY.reversible,
        act: (record) => record.reverse(fact("reversed")),
        status: TradeRecordStatus.REVERSED,
        event: "trade_record.reversed",
        payload: { factKey: "reversed" },
    },
    {
        when: "the purchase of an item on its way is cancelled",
        history: HISTORY.receiving,
        act: (record) => record.cancel(fact("cancelled")),
        status: TradeRecordStatus.CANCELLED,
        event: "trade_record.cancelled",
        payload: { factKey: "cancelled" },
    },
    {
        when: "the purchase of a bought item is disputed",
        history: HISTORY.bought,
        act: (record) => record.dispute(fact("disputed")),
        status: TradeRecordStatus.DISPUTED,
        event: "trade_record.disputed",
        payload: { factKey: "disputed" },
    },
    {
        when: "a sold item's trade is disputed",
        history: HISTORY.sold,
        act: (record) => record.dispute(fact("disputed")),
        status: TradeRecordStatus.DISPUTED,
        event: "trade_record.disputed",
        payload: { factKey: "disputed" },
    },
    {
        when: "an item that came back is listed again on a new deposit",
        history: () => [...HISTORY.listed(), ...cancelledListing()],
        act: (record) =>
            record.list(fact("listed again"), {
                depositId: NEW_DEPOSIT_ID,
                assetId: ASSET_ID,
                listedCents: LISTED_CENTS,
                listedReferenceCents: LISTED_REFERENCE_CENTS,
            }),
        status: TradeRecordStatus.LISTED,
        event: "trade_record.listed",
        payload: {
            factKey: "listed again",
            depositId: NEW_DEPOSIT_ID,
            assetId: ASSET_ID,
            listedCents: LISTED_CENTS,
            listedReferenceCents: LISTED_REFERENCE_CENTS,
        },
    },
];

const cancelledListing = (): TradeRecordEvent[] => {
    const record = given(HISTORY.listed());
    record.cancelListing(fact("listing cancelled"), "cancelled");
    return record.pullDomainEvents() as TradeRecordEvent[];
};

describe("TradeRecord lifecycle", () => {
    describe.each(TRANSITIONS)("When $when", ({ history, act, status, event, payload }) => {
        it(`Should become ${status}`, () => {
            const record = given(history());

            act(record);

            expect(record.getStatus()).toBe(status);
        });

        it(`Should record ${event}`, () => {
            const record = given(history());

            act(record);

            expect(recordedBy(record)).toEqual([{ name: event, payload, at: LATER }]);
        });
    });
});
