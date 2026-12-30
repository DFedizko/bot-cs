import { TradeRecordStatus } from "@/contexts/trade-records/domain/trade-record/trade-record-status";
import { TradeRecordReceivedEvent } from "@/contexts/trade-records/domain/trade-record/events/trade-record-received.event";
import {
    ASSET_ID,
    DEPOSIT_ID,
    fact,
    given,
    HISTORY,
    LISTED_AT,
    LISTED_CENTS,
    PURCHASE_ID,
    RECEIVED_AT,
    RECORD_ID,
    recordedBy,
    TRADE_LOCK_ENDS_AT,
} from "./__builders__/trade-record-history.builder";

const FACT_KEY = "trade_lock_end";
const REPORTED_AT = RECEIVED_AT + 600_000;
const BEFORE_LOCK_END = TRADE_LOCK_ENDS_AT - 1;
const LISTING = {
    depositId: DEPOSIT_ID,
    assetId: ASSET_ID,
    listedCents: LISTED_CENTS,
    listedReferenceCents: null,
};
const lockedWithoutEnd = () => [
    ...HISTORY.receiving(),
    new TradeRecordReceivedEvent(
        RECORD_ID,
        { factKey: `purchase:${PURCHASE_ID}:received`, tradeLockEndsAt: null, steamOfferId: null },
        RECEIVED_AT,
    ),
];
const NO_LONGER_LOCKED = [
    ["tradable", HISTORY.tradable],
    ["listed", HISTORY.listed],
    ["sold", HISTORY.sold],
    ["credited", HISTORY.credited],
] as const;

describe("TradeRecord trade lock", () => {
    it("Should record when CSGOEmpire says the lock ends", () => {
        const record = given(lockedWithoutEnd());

        record.reportTradeLockEnd(fact(FACT_KEY, REPORTED_AT), TRADE_LOCK_ENDS_AT);

        expect(recordedBy(record)).toEqual([
            {
                name: "trade_record.trade_lock_end_reported",
                payload: { factKey: FACT_KEY, tradeLockEndsAt: TRADE_LOCK_ENDS_AT },
                at: REPORTED_AT,
            },
        ]);
    });

    it("Should change only the lock's end", () => {
        const record = given(lockedWithoutEnd());
        const before = record.toPrimitives();

        record.reportTradeLockEnd(fact(FACT_KEY, REPORTED_AT), TRADE_LOCK_ENDS_AT);

        expect(record.toPrimitives()).toEqual({ ...before, tradeLockEndsAt: TRADE_LOCK_ENDS_AT });
    });

    it("Should record the same report only once", () => {
        const record = given(lockedWithoutEnd());
        record.reportTradeLockEnd(fact(FACT_KEY), TRADE_LOCK_ENDS_AT);

        record.reportTradeLockEnd(fact(FACT_KEY), TRADE_LOCK_ENDS_AT);

        expect(recordedBy(record)).toHaveLength(1);
    });

    it.each(NO_LONGER_LOCKED)("Should ignore the lock's end once the item is %s", (_status, history) => {
        const record = given(history());

        record.reportTradeLockEnd(fact(FACT_KEY), TRADE_LOCK_ENDS_AT);

        expect(record.pullDomainEvents()).toEqual([]);
    });

    it.each(NO_LONGER_LOCKED)("Should not unlock again an item that is %s", (_status, history) => {
        const record = given(history());

        record.unlock(fact("another unlock"));

        expect(record.pullDomainEvents()).toEqual([]);
    });

    it.each([
        { when: "after its lock ended", listedAt: LISTED_AT, unlockedAt: TRADE_LOCK_ENDS_AT },
        { when: "before its lock ends", listedAt: BEFORE_LOCK_END, unlockedAt: BEFORE_LOCK_END },
    ])("Should date the unlock of an item listed $when", ({ listedAt, unlockedAt }) => {
        const record = given(HISTORY.tradeLocked());

        record.list(fact("listed", listedAt), LISTING);

        expect(record.toPrimitives()).toMatchObject({ status: TradeRecordStatus.LISTED, unlockedAt, listedAt });
    });
});
