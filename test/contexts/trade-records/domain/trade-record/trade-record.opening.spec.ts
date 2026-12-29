import { TradeRecord } from "@/contexts/trade-records/domain/trade-record/trade-record";
import { TradeRecordStatus } from "@/contexts/trade-records/domain/trade-record/trade-record-status";
import { TradeRecordOrigin } from "@/contexts/trade-records/domain/trade-record/trade-record-origin";
import { TradeRecordNotOpenedError } from "@/contexts/trade-records/domain/trade-record/errors/trade-record-not-opened.error";
import { NegativeCentsError } from "@/contexts/trade-records/domain/trade-record/errors/negative-cents.error";
import { UUID } from "@/packages/domain-primitives/uuid";
import {
    ACCOUNT_ID,
    BOUGHT_AT,
    fact,
    HISTORY,
    MARKET_HASH_NAME,
    PURCHASE_CENTS,
    PURCHASE_ID,
    REFERENCE_CENTS,
    RECORD_ID,
    recordedBy,
    WEAR_FLOAT,
} from "./__builders__/trade-record-history.builder";

const purchase = (purchaseCents = PURCHASE_CENTS, purchaseReferenceCents: number | null = REFERENCE_CENTS) => ({
    accountId: ACCOUNT_ID,
    marketHashName: MARKET_HASH_NAME,
    wearFloat: WEAR_FLOAT,
    purchaseId: PURCHASE_ID,
    purchaseCents,
    purchaseReferenceCents,
});
const COINS_NOT_CENTS = 3.28;
const item = { accountId: ACCOUNT_ID, marketHashName: MARKET_HASH_NAME, wearFloat: null };
const NEGATIVE_CENTS = -1;
const FRACTIONAL_CENTS = 10.5;

describe("TradeRecord opening", () => {
    describe("open", () => {
        it("Should open a bought trade record when the bot's purchase is confirmed", () => {
            expect(TradeRecord.open(purchase(), fact("opened", BOUGHT_AT)).getStatus()).toBe(TradeRecordStatus.BOUGHT);
        });

        it("Should record that the bot bought the item, with its cost and reference price", () => {
            const record = TradeRecord.open(purchase(), fact("opened", BOUGHT_AT));

            expect(recordedBy(record)).toEqual([
                {
                    name: "trade_record.opened",
                    payload: { factKey: "opened", origin: TradeRecordOrigin.BOT, ...purchase() },
                    at: BOUGHT_AT,
                },
            ]);
        });

        it("Should give the trade record a new UUIDv7 identity", () => {
            const id = TradeRecord.open(purchase(), fact("opened")).getId().getValue();

            expect(UUID.isValid(id) && id.charAt(14)).toBe("7");
        });

        it.each([NEGATIVE_CENTS, FRACTIONAL_CENTS])("Should refuse a purchase cost of %p coin cents", (cents) => {
            expect(() => TradeRecord.open(purchase(cents), fact("opened"))).toThrow(NegativeCentsError);
        });

        it.each([NEGATIVE_CENTS, COINS_NOT_CENTS])("Should refuse a reference price of %p coin cents", (cents) => {
            expect(() => TradeRecord.open(purchase(PURCHASE_CENTS, cents), fact("opened"))).toThrow(NegativeCentsError);
        });

        it("Should open a trade record whose reference price is unknown", () => {
            const record = TradeRecord.open(purchase(PURCHASE_CENTS, null), fact("opened"));

            expect(record.toPrimitives()).toMatchObject({ purchaseReferenceCents: null });
        });
    });

    describe("openByHand", () => {
        it("Should open a bought trade record for an item the user bought by hand", () => {
            const record = TradeRecord.openByHand(purchase(), fact("opened", BOUGHT_AT));

            expect(record.toPrimitives()).toMatchObject({
                origin: TradeRecordOrigin.MANUAL,
                status: TradeRecordStatus.BOUGHT,
                purchaseCents: PURCHASE_CENTS,
                boughtAt: BOUGHT_AT,
            });
        });

        it("Should refuse a negative purchase cost", () => {
            expect(() => TradeRecord.openByHand(purchase(NEGATIVE_CENTS), fact("opened"))).toThrow(NegativeCentsError);
        });

        it("Should refuse a reference price in coins instead of coin cents", () => {
            const opening = () => TradeRecord.openByHand(purchase(PURCHASE_CENTS, COINS_NOT_CENTS), fact("opened"));

            expect(opening).toThrow(NegativeCentsError);
        });
    });

    describe("discover", () => {
        it("Should open a tradable trade record for an item whose purchase it never saw", () => {
            expect(TradeRecord.discover(item, fact("discovered")).getStatus()).toBe(TradeRecordStatus.TRADABLE);
        });

        it("Should record an unknown origin with no cost and no purchase time", () => {
            const record = TradeRecord.discover(item, fact("discovered"));

            expect(record.toPrimitives()).toMatchObject({
                origin: TradeRecordOrigin.UNKNOWN,
                purchaseCents: null,
                boughtAt: null,
            });
        });
    });

    describe("fromHistory", () => {
        it("Should rebuild the trade record at the version of its last event", () => {
            const record = TradeRecord.fromHistory(RECORD_ID, HISTORY.credited());

            expect(record.toPrimitives()).toMatchObject({
                id: RECORD_ID.getValue(),
                version: HISTORY.credited().length,
                status: TradeRecordStatus.CREDITED,
            });
        });

        it("Should refuse a history that doesn't start with the opening", () => {
            const [, ...withoutOpening] = HISTORY.tradeLocked();

            expect(() => TradeRecord.fromHistory(RECORD_ID, withoutOpening)).toThrow(TradeRecordNotOpenedError);
        });
    });
});
