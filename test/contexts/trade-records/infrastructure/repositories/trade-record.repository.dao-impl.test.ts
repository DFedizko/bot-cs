import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { CLOCK } from "@/packages/external/di/packages.identifiers";
import { ClockFakeAdapter } from "@/packages/external/clock/clock.fake-adapter";
import {
    TRADE_RECORD_EVENTS_DAO,
    TRADE_RECORD_REPOSITORY,
    TRADE_RECORDS_PROJECTION_DAO,
} from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { ConcurrencyConflictError } from "@/packages/error/concurrency-conflict.error";
import { TradeRecordNotFoundError } from "@/contexts/trade-records/application/trade-record-not-found.error";
import { TradeRecordStatus } from "@/contexts/trade-records/domain/trade-record/trade-record-status";
import {
    ACCOUNT_ID,
    ASSET_ID,
    DEPOSIT_ID,
    fact,
    MARKET_HASH_NAME,
    PURCHASE_ID,
    SALE_CENTS,
} from "../../domain/trade-record/__builders__/trade-record-history.builder";
import {
    boughtRecord,
    listedRecord,
    receivedRecord,
} from "../../domain/trade-record/__builders__/trade-record.builder";

const SAVED_AT = Date.parse("2026-12-09T12:00:00.000Z");
const OTHER_PURCHASE_ID = 900000018;
const EARLIER = Date.parse("2026-11-30T10:00:00.000Z");

const repository = () => container.get(TRADE_RECORD_REPOSITORY);

let container: Container;

describe("TradeRecordRepositoryDaoImpl", () => {
    beforeEach(() => {
        container = testContainer();
        container.rebind(CLOCK).toConstantValue(new ClockFakeAdapter(SAVED_AT));
    });

    it("Should rebuild a saved trade record from its events", async () => {
        const record = listedRecord();
        await repository().save(record);

        const found = await repository().findById(record.getId());

        expect(found?.toPrimitives()).toEqual(record.toPrimitives());
    });

    it("Should append each of the record's new events to its stream, in order", async () => {
        const record = listedRecord();

        await repository().save(record);

        const stream = await container.get(TRADE_RECORD_EVENTS_DAO).readStream(record.getId().getValue());
        expect(stream.map(({ streamVersion, eventType }) => [streamVersion, eventType])).toEqual([
            [1, "trade_record.opened"],
            [2, "trade_record.received"],
            [3, "trade_record.unlocked"],
            [4, "trade_record.listed"],
        ]);
    });

    it("Should write the projection row of the record with the events", async () => {
        const record = listedRecord();

        await repository().save(record);

        const [row] = await container.get(TRADE_RECORDS_PROJECTION_DAO).readAll();
        expect(row).toMatchObject({ status: TradeRecordStatus.LISTED, streamVersion: 4, updatedAt: SAVED_AT });
    });

    it.each([
        ["purchase id", () => repository().findByPurchaseId(PURCHASE_ID)],
        ["asset id", () => repository().findByAssetId(ASSET_ID)],
        ["deposit id", () => repository().findByDepositId(DEPOSIT_ID)],
    ])("Should find a trade record by its %s", async (_key, find) => {
        const record = listedRecord();
        await repository().save(record);

        const found = await find();

        expect(found?.getId()).toEqual(record.getId());
    });

    it.each([
        ["purchase id", () => repository().getByPurchaseId(PURCHASE_ID)],
        ["deposit id", () => repository().getByDepositId(DEPOSIT_ID)],
    ])("Should get a trade record by its %s", async (_key, get) => {
        const record = listedRecord();
        await repository().save(record);

        const found = await get();

        expect(found.getId()).toEqual(record.getId());
    });

    it.each([
        ["purchase id", () => repository().getByPurchaseId(PURCHASE_ID)],
        ["deposit id", () => repository().getByDepositId(DEPOSIT_ID)],
    ])("Should refuse to get a trade record by a %s it never recorded", async (_key, get) => {
        await expect(get()).rejects.toThrow(TradeRecordNotFoundError);
    });

    it("Should find nothing for a purchase it never recorded", async () => {
        expect(await repository().findByPurchaseId(PURCHASE_ID)).toBeUndefined();
    });

    it("Should find the item of the account bought first among those awaiting a listing", async () => {
        const first = receivedRecord({ purchaseId: OTHER_PURCHASE_ID }, EARLIER);
        await repository().save(receivedRecord());
        await repository().save(first);

        const found = await repository().findAwaitingListing({
            accountId: ACCOUNT_ID,
            marketHashName: MARKET_HASH_NAME,
        });

        expect(found?.getId()).toEqual(first.getId());
    });

    it("Should not offer an item still on its way as awaiting a listing", async () => {
        await repository().save(boughtRecord());

        const found = await repository().findAwaitingListing({
            accountId: ACCOUNT_ID,
            marketHashName: MARKET_HASH_NAME,
        });

        expect(found).toBeUndefined();
    });

    describe("Given two writers that loaded the same version", () => {
        const loadTwice = async () => {
            const record = listedRecord();
            await repository().save(record);
            return Promise.all([repository().findById(record.getId()), repository().findById(record.getId())]);
        };

        it("Should refuse the second save with a conflict", async () => {
            const [first, second] = await loadTwice();
            first?.sell(fact("sold by the first"), SALE_CENTS, null);
            second?.sell(fact("sold by the second"), SALE_CENTS, null);
            await repository().save(first!);

            await expect(repository().save(second!)).rejects.toThrow(ConcurrencyConflictError);
        });

        it("Should keep the projection of the first save", async () => {
            const [first, second] = await loadTwice();
            first?.sell(fact("sold by the first"), SALE_CENTS, null);
            second?.cancelListing(fact("cancelled by the second"), "cancelled");
            await repository().save(first!);

            await repository()
                .save(second!)
                .catch(() => undefined);

            const [row] = await container.get(TRADE_RECORDS_PROJECTION_DAO).readAll();
            expect(row.status).toBe(TradeRecordStatus.SOLD);
        });
    });
});
