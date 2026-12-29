import type { TradeRecord } from "@/contexts/trade-records/domain/trade-record/trade-record";
import { TradeRecordStatus } from "@/contexts/trade-records/domain/trade-record/trade-record-status";
import {
    ASSET_ID,
    DEPOSIT_ID,
    fact,
    given,
    HISTORY,
    LISTED_CENTS,
    LISTED_REFERENCE_CENTS,
    REFERENCE_CENTS,
    SALE_CENTS,
    SALE_REFERENCE_CENTS,
} from "./__builders__/trade-record-history.builder";

const NEW_PRICE_CENTS = LISTED_CENTS + 1;
const NEW_REFERENCE_CENTS = 990;
const NEW_DEPOSIT_ID = DEPOSIT_ID + 1;
const STRANGE_CENTS = [-1, 10.5, Number.NaN];

const listing = (listedReferenceCents: number | null, overrides = {}) => ({
    depositId: DEPOSIT_ID,
    assetId: ASSET_ID,
    listedCents: LISTED_CENTS,
    listedReferenceCents,
    ...overrides,
});

const pricesOf = (record: TradeRecord) => {
    const { purchaseReferenceCents, listedReferenceCents, saleReferenceCents } = record.toPrimitives();
    return [purchaseReferenceCents, listedReferenceCents, saleReferenceCents];
};

describe("TradeRecord reference prices", () => {
    it("Should keep the reference price of each moment once sold", () => {
        const record = given(HISTORY.sold());

        expect(pricesOf(record)).toEqual([REFERENCE_CENTS, LISTED_REFERENCE_CENTS, SALE_REFERENCE_CENTS]);
    });

    it("Should take the reference price of the new listing price", () => {
        const record = given(HISTORY.listed());

        record.list(fact("new price"), listing(NEW_REFERENCE_CENTS, { listedCents: NEW_PRICE_CENTS }));

        expect(pricesOf(record)).toEqual([REFERENCE_CENTS, NEW_REFERENCE_CENTS, null]);
    });

    it("Should not keep the old reference price for a new listing price whose own is unknown", () => {
        const record = given(HISTORY.listed());

        record.list(fact("new price"), listing(null, { listedCents: NEW_PRICE_CENTS }));

        expect(pricesOf(record)).toEqual([REFERENCE_CENTS, null, null]);
    });

    it("Should take the reference price of the new listing after a cancelled one", () => {
        const record = given(HISTORY.listed());
        record.cancelListing(fact("cancelled"), "cancelled");

        record.list(fact("listed again"), listing(NEW_REFERENCE_CENTS, { depositId: NEW_DEPOSIT_ID }));

        expect(pricesOf(record)).toEqual([REFERENCE_CENTS, NEW_REFERENCE_CENTS, null]);
    });

    it("Should forget the reference price of a sale that came back", () => {
        const record = given(HISTORY.sold());

        record.cancelListing(fact("timed out"), "timed_out");

        expect(pricesOf(record)).toEqual([REFERENCE_CENTS, LISTED_REFERENCE_CENTS, null]);
    });

    it("Should not fill an unknown reference price of the sale from the listing", () => {
        const record = given(HISTORY.listed());

        record.sell(fact("sold"), SALE_CENTS, null);

        expect(pricesOf(record)).toEqual([REFERENCE_CENTS, LISTED_REFERENCE_CENTS, null]);
    });

    describe.each(STRANGE_CENTS)("Given a strange reference price of %p", (strange) => {
        it("Should still record the listing, with the price unknown", () => {
            const record = given(HISTORY.tradable());

            record.list(fact("listed"), listing(strange));

            expect(record.toPrimitives()).toMatchObject({
                status: TradeRecordStatus.LISTED,
                listedReferenceCents: null,
            });
        });

        it("Should still record the sale, with the price unknown", () => {
            const record = given(HISTORY.listed());

            record.sell(fact("sold"), SALE_CENTS, strange);

            expect(record.toPrimitives()).toMatchObject({ status: TradeRecordStatus.SOLD, saleReferenceCents: null });
        });
    });
});
