import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { itemInspection } from "@/contexts/shared-kernel/domain/__builders__/item-inspection.builder";
import { TradeLockEndedEvent } from "@/contexts/shared-kernel/events/trade-lock-ended.event";
import { ASYNC_EVENT_BUS } from "@/packages/external/di/packages.identifiers";
import {
    END_TRADE_LOCK_HANDLER,
    RECORD_LISTING_HANDLER,
} from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { EndTradeLockCommand } from "@/contexts/trade-records/application/end-trade-lock/end-trade-lock.command";
import { RecordListingCommand } from "@/contexts/trade-records/application/record-listing/record-listing.command";
import type { TradeRecord } from "@/contexts/trade-records/domain/trade-record/trade-record";
import {
    ACCOUNT_ID,
    ASSET_ID,
    DEPOSIT_ID,
    fact,
    LISTED_AT,
    LISTED_CENTS,
    MARKET_HASH_NAME,
    PURCHASE_ID,
    RECEIVED_AT,
    TRADE_LOCK_ENDS_AT,
} from "../../domain/trade-record/__builders__/trade-record-history.builder";
import { boughtRecord } from "../../domain/trade-record/__builders__/trade-record.builder";
import { saved } from "../__builders__/saved-trade-record.builder";

const OFFER_ID = "9000000021";
const ENDED = { accountId: ACCOUNT_ID, purchaseId: PURCHASE_ID, steamOfferId: OFFER_ID };

const received = (steamOfferId: string | null = OFFER_ID): TradeRecord => {
    const record = boughtRecord();
    record.receive(fact(`purchase:${PURCHASE_ID}:received`, RECEIVED_AT), TRADE_LOCK_ENDS_AT, steamOfferId);
    return record;
};
const inspected = (): TradeRecord => {
    const record = received();
    record.inspectItem(fact(`purchase:${PURCHASE_ID}:inspected`, RECEIVED_AT), itemInspection({ patternNumber: null }));
    return record;
};
const endLock = (): Promise<void> =>
    container
        .get(END_TRADE_LOCK_HANDLER)
        .handle(new EndTradeLockCommand({ purchaseId: PURCHASE_ID, at: TRADE_LOCK_ENDS_AT }));
const listItem = (): Promise<void> =>
    container.get(RECORD_LISTING_HANDLER).handle(
        new RecordListingCommand({
            accountId: ACCOUNT_ID,
            depositId: DEPOSIT_ID,
            assetId: ASSET_ID,
            marketHashName: MARKET_HASH_NAME,
            listedCents: LISTED_CENTS,
            listedReferenceCents: null,
            at: LISTED_AT,
        }),
    );
const watchLockEnds = () => {
    const publishSpy = jest.spyOn(container.get(ASYNC_EVENT_BUS), "publish");
    return () =>
        publishSpy.mock.calls
            .flatMap(([events]) => events)
            .filter(({ name }) => name === TradeLockEndedEvent.EVENT_NAME)
            .map(({ payload }) => payload);
};

let container: Container;

describe("Announcing the end of a trade lock", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it.each([
        { way: "its time comes", end: endLock },
        { way: "the item is listed first", end: listItem },
    ])("Should announce it when $way", async ({ end }) => {
        await saved(container, received());
        const lockEnds = watchLockEnds();

        await end();

        expect(lockEnds()).toEqual([ENDED]);
    });

    it("Should announce it only once when both happen", async () => {
        await saved(container, received());
        const lockEnds = watchLockEnds();
        await endLock();

        await listItem();

        expect(lockEnds()).toEqual([ENDED]);
    });

    it.each([
        { reason: "the item was already inspected", build: inspected },
        { reason: "the Steam offer is unknown", build: () => received(null) },
    ])("Should announce nothing when $reason", async ({ build }) => {
        await saved(container, build());
        const lockEnds = watchLockEnds();

        await endLock();

        expect(lockEnds()).toEqual([]);
    });
});
