import type { TradeRecord } from "@/contexts/trade-records/domain/trade-record/trade-record";
import { TradeRecordStatus } from "@/contexts/trade-records/domain/trade-record/trade-record-status";
import { TradeRecordDeliveredEvent } from "@/contexts/trade-records/domain/trade-record/events/trade-record-delivered.event";
import { TradeRecordListingCancelledEvent } from "@/contexts/trade-records/domain/trade-record/events/trade-record-listing-cancelled.event";
import {
    ASSET_ID,
    DELIVERED_AT,
    DEPOSIT_ID,
    fact,
    given,
    HISTORY,
    LATER,
    LISTED_CENTS,
    LISTED_REFERENCE_CENTS,
    RECORD_ID,
    recordedBy,
} from "./__builders__/trade-record-history.builder";

const TIMED_OUT = "timed_out";
const CANCELLED = "cancelled";
const DELIVERED_KEY = `deposit:${DEPOSIT_ID}:delivered`;
const OTHER_DEPOSIT = {
    depositId: DEPOSIT_ID + 1,
    assetId: ASSET_ID,
    listedCents: LISTED_CENTS,
    listedReferenceCents: LISTED_REFERENCE_CENTS,
};

const accept = (record: TradeRecord) => record.deliver(fact(DELIVERED_KEY, DELIVERED_AT));
const end = (record: TradeRecord, ending: string) =>
    record.cancelListing(fact(`deposit:${DEPOSIT_ID}:${ending}`), ending);
const listElsewhere = (record: TradeRecord) => record.list(fact("listed elsewhere"), OTHER_DEPOSIT);
const outcomeOf = (record: TradeRecord) => {
    const { status, deliveredAt, endedAt } = record.toPrimitives();
    return { status, deliveredAt, endedAt };
};
const takenBackWithDelivery = () =>
    given([
        ...HISTORY.sold(),
        new TradeRecordDeliveredEvent(RECORD_ID, { factKey: DELIVERED_KEY }, DELIVERED_AT),
        new TradeRecordListingCancelledEvent(RECORD_ID, { factKey: "ended", reason: TIMED_OUT }, LATER),
    ]);

describe("TradeRecord of a buyer who accepted although the sale ended", () => {
    describe.each([TIMED_OUT, CANCELLED])("Given a sale that ended as %s", (ending) => {
        it("Should be disputed when the acceptance is recorded after the ending", () => {
            const record = given(HISTORY.sold());
            end(record, ending);

            accept(record);

            expect(outcomeOf(record)).toEqual({
                status: TradeRecordStatus.DISPUTED,
                deliveredAt: DELIVERED_AT,
                endedAt: DELIVERED_AT,
            });
        });

        it("Should be disputed when the ending is recorded after the acceptance", () => {
            const record = given(HISTORY.sold());
            accept(record);

            end(record, ending);

            expect(outcomeOf(record)).toEqual({
                status: TradeRecordStatus.DISPUTED,
                deliveredAt: DELIVERED_AT,
                endedAt: LATER,
            });
        });

        it("Should be tradable again when the buyer never accepted", () => {
            const record = given(HISTORY.sold());

            end(record, ending);

            expect(outcomeOf(record)).toEqual({
                status: TradeRecordStatus.TRADABLE,
                deliveredAt: null,
                endedAt: null,
            });
        });
    });

    it("Should be disputed when a delivered sale ends during its reversal window", () => {
        const record = given(HISTORY.reversible());

        end(record, CANCELLED);

        expect(outcomeOf(record)).toEqual({
            status: TradeRecordStatus.DISPUTED,
            deliveredAt: DELIVERED_AT,
            endedAt: LATER,
        });
    });

    it("Should record the delivery, then the dispute it causes", () => {
        const record = given(HISTORY.sold());
        end(record, TIMED_OUT);
        record.pullDomainEvents();

        accept(record);

        expect(recordedBy(record)).toEqual([
            { name: "trade_record.delivered", payload: { factKey: DELIVERED_KEY }, at: DELIVERED_AT },
            { name: "trade_record.disputed", payload: { factKey: `${DELIVERED_KEY}:disputed` }, at: DELIVERED_AT },
        ]);
    });

    it.each([
        ["the acceptance", accept],
        ["the same ending", (record: TradeRecord) => end(record, TIMED_OUT)],
        ["another ending", (record: TradeRecord) => end(record, CANCELLED)],
    ])("Should record nothing more when %s is repeated, in either order", (_fact, repeat) => {
        const acceptedLast = given(HISTORY.sold());
        end(acceptedLast, TIMED_OUT);
        accept(acceptedLast);
        const endedLast = given(HISTORY.sold());
        accept(endedLast);
        end(endedLast, TIMED_OUT);
        const records = [acceptedLast, endedLast];
        records.forEach((record) => record.pullDomainEvents());

        records.forEach(repeat);

        expect(records.flatMap((record) => record.pullDomainEvents())).toEqual([]);
    });

    it("Should read a stored delivery followed by a cancelled listing as before", () => {
        expect(outcomeOf(takenBackWithDelivery())).toEqual({
            status: TradeRecordStatus.TRADABLE,
            deliveredAt: null,
            endedAt: null,
        });
    });

    it("Should be tradable again when another deposit than the accepted one ends", () => {
        const record = takenBackWithDelivery();
        listElsewhere(record);

        record.cancelListing(fact("other deposit ended"), TIMED_OUT);

        expect(record.getStatus()).toBe(TradeRecordStatus.TRADABLE);
    });
});
