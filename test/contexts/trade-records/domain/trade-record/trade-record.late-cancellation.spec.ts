import type { TradeRecord } from "@/contexts/trade-records/domain/trade-record/trade-record";
import { Fact } from "@/packages/building-blocks/fact";
import { TradeRecordStatus } from "@/contexts/trade-records/domain/trade-record/trade-record-status";
import { InvalidTradeRecordTransitionError } from "@/contexts/trade-records/domain/trade-record/errors/invalid-trade-record-transition.error";
import {
    ASSET_ID,
    CREDITED_AT,
    CREDITED_CENTS,
    DELIVERED_AT,
    DEPOSIT_ID,
    fact,
    given,
    HISTORY,
    LATER,
    LISTED_AT,
    LISTED_CENTS,
    LISTED_REFERENCE_CENTS,
    recordedBy,
    REVERSAL_WINDOW_ENDS_AT,
    SALE_CENTS,
    SOLD_AT,
} from "./__builders__/trade-record-history.builder";
import { reversibleRecord } from "./__builders__/trade-record.builder";

const TIMED_OUT = "timed_out";
const CANCELLED = "cancelled";
const ENDINGS = [CANCELLED, TIMED_OUT];
const LISTED_AGAIN_KEY = "listed again";
const LISTING = {
    depositId: DEPOSIT_ID,
    assetId: ASSET_ID,
    listedCents: LISTED_CENTS,
    listedReferenceCents: LISTED_REFERENCE_CENTS,
};
const NEW_LISTING = { ...LISTING, depositId: DEPOSIT_ID + 1 };
const NO_SALE = {
    saleCents: null,
    saleReferenceCents: null,
    soldAt: null,
    deliveredAt: null,
    reversibleAt: null,
    reversalWindowEndsAt: null,
    endedAt: null,
};

const undelivered = (): TradeRecord => {
    const record = reversibleRecord();
    record.pullDomainEvents();
    return record;
};
const end = (record: TradeRecord, ending: string) =>
    record.cancelListing(fact(`deposit:${DEPOSIT_ID}:${ending}`), ending);
const listAgain = (record: TradeRecord) => record.list(fact(LISTED_AGAIN_KEY), NEW_LISTING);

describe("TradeRecord of a sale that became reversible although the buyer never accepted", () => {
    describe.each(ENDINGS)("When it ends as %s", (ending) => {
        it("Should be tradable again, with nothing left of the sale", () => {
            const record = undelivered();

            end(record, ending);

            expect(record.toPrimitives()).toMatchObject({ ...NO_SALE, status: TradeRecordStatus.TRADABLE });
        });

        it("Should be disputed when the delivery was recorded", () => {
            const record = given(HISTORY.reversible());

            end(record, ending);

            expect(record.toPrimitives()).toMatchObject({
                status: TradeRecordStatus.DISPUTED,
                deliveredAt: DELIVERED_AT,
                saleCents: SALE_CENTS,
            });
        });

        it.each([
            [
                "the reversal window",
                (r: TradeRecord) => r.startReversalWindow(fact(`deposit:${DEPOSIT_ID}:reversible`), null),
            ],
            ["the sale", (r: TradeRecord) => r.sell(fact(`deposit:${DEPOSIT_ID}:sold`), null, null)],
            ["the listing", (r: TradeRecord) => r.list(fact("late listing report"), LISTING)],
            ["a cancellation", (r: TradeRecord) => end(r, CANCELLED)],
            ["a timeout", (r: TradeRecord) => end(r, TIMED_OUT)],
        ])("Should record nothing when %s of the old deposit is reported again", (_fact, repeat) => {
            const record = undelivered();
            end(record, ending);
            record.pullDomainEvents();

            repeat(record);

            expect(record.pullDomainEvents()).toEqual([]);
        });
    });

    it("Should be disputed when the acceptance is recorded after the cancellation", () => {
        const record = undelivered();
        end(record, CANCELLED);

        record.deliver(fact(`deposit:${DEPOSIT_ID}:delivered`, DELIVERED_AT));

        expect(record.getStatus()).toBe(TradeRecordStatus.DISPUTED);
    });

    describe("When the item is listed on a new deposit", () => {
        it("Should first record that the old sale ended, then the listing", () => {
            const record = undelivered();

            listAgain(record);

            expect(recordedBy(record)).toEqual([
                {
                    name: "trade_record.listing_cancelled",
                    payload: { factKey: `deposit:${DEPOSIT_ID}:ended_by_new_listing`, reason: "ended_by_new_listing" },
                    at: LATER,
                },
                { name: "trade_record.listed", payload: { factKey: LISTED_AGAIN_KEY, ...NEW_LISTING }, at: LATER },
            ]);
        });

        it("Should be listed on the new deposit, with nothing left of the old sale", () => {
            const record = undelivered();

            listAgain(record);

            expect(record.toPrimitives()).toMatchObject({
                ...NO_SALE,
                status: TradeRecordStatus.LISTED,
                depositId: NEW_LISTING.depositId,
            });
        });

        it("Should record nothing when the new listing is reported twice", () => {
            const record = undelivered();
            listAgain(record);
            record.pullDomainEvents();

            listAgain(record);

            expect(record.pullDomainEvents()).toEqual([]);
        });

        it("Should refuse the listing when the delivery was recorded", () => {
            const record = given(HISTORY.reversible());

            expect(() => listAgain(record)).toThrow(InvalidTradeRecordTransitionError);
            expect(record.pullDomainEvents()).toEqual([]);
        });
    });

    it("Should refuse the listing of another deposit dated before the sale, and keep the sale", () => {
        const record = undelivered();

        expect(() => record.list(fact("late listing report", LISTED_AT), NEW_LISTING)).toThrow(
            InvalidTradeRecordTransitionError,
        );
        expect(record.pullDomainEvents()).toEqual([]);
    });

    it("Should record nothing when the old deposit's listing is reported again during its reversal window", () => {
        const record = undelivered();

        record.list(fact("late listing report", LISTED_AT), LISTING);

        expect(record.pullDomainEvents()).toEqual([]);
    });

    it("Should keep the sale and its window when it is credited", () => {
        const record = undelivered();

        record.credit(fact("credited", CREDITED_AT), CREDITED_CENTS);

        expect(record.toPrimitives()).toMatchObject({
            status: TradeRecordStatus.CREDITED,
            creditedCents: CREDITED_CENTS,
            saleCents: SALE_CENTS,
            soldAt: SOLD_AT,
            reversalWindowEndsAt: REVERSAL_WINDOW_ENDS_AT,
        });
    });

    it.each([
        { when: "before the listing", at: LISTED_AT - 1, status: TradeRecordStatus.LISTED },
        { when: "when it was listed", at: LISTED_AT, status: TradeRecordStatus.TRADABLE },
    ])("Should be $status after an end dated $when", ({ at, status }) => {
        const record = given(HISTORY.listed());

        record.cancelListing(Fact.of({ key: "old offer cancelled", at }), CANCELLED);

        expect(record.getStatus()).toBe(status);
    });
});
