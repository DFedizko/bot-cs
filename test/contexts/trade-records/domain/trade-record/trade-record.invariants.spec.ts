import type { TradeRecord } from "@/contexts/trade-records/domain/trade-record/trade-record";
import type { TradeRecordEvent } from "@/contexts/trade-records/domain/trade-record/events/trade-record.event";
import { TradeRecordStatus } from "@/contexts/trade-records/domain/trade-record/trade-record-status";
import { InvalidTradeRecordTransitionError } from "@/contexts/trade-records/domain/trade-record/errors/invalid-trade-record-transition.error";
import { NegativeCentsError } from "@/contexts/trade-records/domain/trade-record/errors/negative-cents.error";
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
    PURCHASE_ID,
    recordedBy,
    SALE_CENTS,
} from "./__builders__/trade-record-history.builder";

type OutOfOrder = { fact: string; history: () => TradeRecordEvent[]; act: (record: TradeRecord) => void };

const LISTING = {
    depositId: DEPOSIT_ID,
    assetId: ASSET_ID,
    listedCents: LISTED_CENTS,
    listedReferenceCents: LISTED_REFERENCE_CENTS,
};
const COST_CENTS = 900;
const OTHER_DEPOSIT_ID = DEPOSIT_ID + 1;

const OUT_OF_ORDER: OutOfOrder[] = [
    {
        fact: "a sale of an item not listed yet",
        history: HISTORY.tradable,
        act: (r) => r.sell(fact("s"), SALE_CENTS, null),
    },
    { fact: "a credit of an item not sold yet", history: HISTORY.listed, act: (r) => r.credit(fact("c"), 1) },
    {
        fact: "a listing of an item still on its way",
        history: HISTORY.receiving,
        act: (r) => r.list(fact("l"), LISTING),
    },
    { fact: "a receipt of a listed item", history: HISTORY.listed, act: (r) => r.receive(fact("r"), null) },
    {
        fact: "a reversal window before the sale",
        history: HISTORY.listed,
        act: (r) => r.startReversalWindow(fact("w"), null),
    },
    { fact: "a delivery of an unsold item", history: HISTORY.listed, act: (r) => r.deliver(fact("d")) },
    { fact: "a cancelled purchase of a received item", history: HISTORY.tradeLocked, act: (r) => r.cancel(fact("x")) },
    { fact: "a reversal of a credited sale", history: HISTORY.credited, act: (r) => r.reverse(fact("v")) },
    {
        fact: "a cancelled listing of an item never listed",
        history: HISTORY.tradable,
        act: (r) => r.cancelListing(fact("e"), "cancelled"),
    },
    {
        fact: "a new listing of a credited item",
        history: HISTORY.credited,
        act: (r) => r.list(fact("l"), { ...LISTING, depositId: OTHER_DEPOSIT_ID }),
    },
];

describe("TradeRecord invariants", () => {
    describe.each(OUT_OF_ORDER)("Given $fact", ({ history, act }) => {
        it("Should refuse the fact that arrived out of order", () => {
            const record = given(history());

            expect(() => act(record)).toThrow(InvalidTradeRecordTransitionError);
        });

        it("Should record nothing", () => {
            const record = given(history());

            expect(() => act(record)).toThrow();
            expect(record.pullDomainEvents()).toEqual([]);
        });
    });

    describe("Given a fact it already recorded", () => {
        it("Should record nothing for the same receipt applied twice", () => {
            const record = given(HISTORY.tradeLocked());

            record.receive(fact(`purchase:${PURCHASE_ID}:received`), null);

            expect(record.pullDomainEvents()).toEqual([]);
        });

        it("Should record nothing for the same credit applied twice, even after the trade ended", () => {
            const record = given(HISTORY.credited());

            record.credit(fact(`deposit:${DEPOSIT_ID}:credited`), CREDITED_CENTS);

            expect(record.pullDomainEvents()).toEqual([]);
        });

        it("Should record nothing when the same fact reaches a new trade record twice in one decision", () => {
            const record = given(HISTORY.tradable());
            record.list(fact("listed"), LISTING);

            record.list(fact("listed"), LISTING);

            expect(recordedBy(record)).toHaveLength(1);
        });

        it("Should record nothing when a listing that already ended is reported ended again", () => {
            const record = given(HISTORY.listed());
            record.cancelListing(fact("sale offer cancelled"), "cancelled");
            record.pullDomainEvents();

            record.cancelListing(fact("deposit timed out"), "timed_out");

            expect(record.pullDomainEvents()).toEqual([]);
        });

        it.each([
            ["reversed", HISTORY.sold, (r: TradeRecord) => r.reverse(fact("reversed"))],
            ["disputed", HISTORY.sold, (r: TradeRecord) => r.dispute(fact("disputed"))],
        ])("Should still record a delivery seen after the sale was %s", (_ending, history, end) => {
            const record = given(history());
            end(record);
            record.pullDomainEvents();

            record.deliver(fact("delivered"));

            expect(record.pullDomainEvents()).toHaveLength(1);
        });

        it.each([
            ["sold", HISTORY.sold],
            ["credited", HISTORY.credited],
        ])("Should record nothing for a late report of its deposit's listing once %s", (_status, history) => {
            const record = given(history());

            record.list(fact("late listing report"), LISTING);

            expect(record.pullDomainEvents()).toEqual([]);
        });

        it("Should not list again a deposit whose listing was cancelled", () => {
            const record = given(HISTORY.listed());
            record.cancelListing(fact("cancelled"), "cancelled");
            record.pullDomainEvents();

            record.list(fact("stale listing report"), LISTING);

            expect(record.pullDomainEvents()).toEqual([]);
        });

        it("Should record nothing for a new price fact that keeps the same price", () => {
            const record = given(HISTORY.listed());

            record.list(fact("same price"), LISTING);

            expect(record.pullDomainEvents()).toEqual([]);
        });
    });

    describe("Given a listing of an item still trade locked", () => {
        it("Should first record that its trade lock ended, then the listing", () => {
            const record = given(HISTORY.tradeLocked());

            record.list(fact("listed"), LISTING);

            expect(recordedBy(record).map(({ name, payload }) => [name, payload.factKey])).toEqual([
                ["trade_record.unlocked", "listed:unlocked"],
                ["trade_record.listed", "listed"],
            ]);
        });

        it("Should be listed", () => {
            const record = given(HISTORY.tradeLocked());

            record.list(fact("listed"), LISTING);

            expect(record.getStatus()).toBe(TradeRecordStatus.LISTED);
        });
    });

    describe("Given facts that change no status", () => {
        it("Should record the cost set later on, whatever the status", () => {
            const record = given(HISTORY.credited());

            record.setCost(fact("cost"), COST_CENTS);

            expect(recordedBy(record)).toEqual([
                { name: "trade_record.cost_set", payload: { factKey: "cost", purchaseCents: COST_CENTS }, at: LATER },
            ]);
        });

        it("Should record the notes written on the trade", () => {
            const record = given(HISTORY.listed());

            record.writeNotes(fact("notes"), "Bought for a craft");

            expect(record.toPrimitives().notes).toBe("Bought for a craft");
        });

        it("Should refuse a negative cost", () => {
            expect(() => given(HISTORY.listed()).setCost(fact("cost"), -COST_CENTS)).toThrow(NegativeCentsError);
        });
    });
});

describe("TradeRecord amounts not reported", () => {
    it("Should take the listed price as the sale price when the sale reports none", () => {
        const record = given(HISTORY.listed());

        record.sell(fact("sold"), null, null);

        expect(record.toPrimitives().saleCents).toBe(LISTED_CENTS);
    });

    it("Should take the sale price as the credited coins when the credit reports none", () => {
        const record = given(HISTORY.reversible());

        record.credit(fact("credited"), null);

        expect(record.toPrimitives().creditedCents).toBe(SALE_CENTS);
    });
});
