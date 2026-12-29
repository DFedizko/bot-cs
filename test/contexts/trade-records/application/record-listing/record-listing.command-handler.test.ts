import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import {
    RECORD_LISTING_HANDLER,
    TRADE_RECORD_EVENTS_DAO,
} from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { RecordListingCommand } from "@/contexts/trade-records/application/record-listing/record-listing.command";
import { TradeRecordStatus } from "@/contexts/trade-records/domain/trade-record/trade-record-status";
import { TradeRecordOrigin } from "@/contexts/trade-records/domain/trade-record/trade-record-origin";
import {
    ACCOUNT_ID,
    ASSET_ID,
    DEPOSIT_ID,
    fact,
    LISTED_AT,
    LISTED_CENTS,
    LISTED_REFERENCE_CENTS,
    MARKET_HASH_NAME,
    PURCHASE_ID,
} from "../../domain/trade-record/__builders__/trade-record-history.builder";
import { listedRecord, receivedRecord } from "../../domain/trade-record/__builders__/trade-record.builder";
import { projectionOf, saved } from "../__builders__/saved-trade-record.builder";

const NEW_PRICE_CENTS = 1100;
const REPRICED_AT = LISTED_AT + 60_000;
const REPRICED_BACK_AT = REPRICED_AT + 60_000;
const RECORDED_UNTIL_REPRICED = 3;
const NEW_DEPOSIT_ID = 900000013;
const LATER_PURCHASE_ID = PURCHASE_ID + 1;
const LATER_BOUGHT_AT = LISTED_AT - 1;

const recordListing = (overrides: Partial<ConstructorParameters<typeof RecordListingCommand>[0]> = {}) =>
    new RecordListingCommand({
        accountId: ACCOUNT_ID,
        depositId: DEPOSIT_ID,
        assetId: ASSET_ID,
        marketHashName: MARKET_HASH_NAME,
        listedCents: LISTED_CENTS,
        listedReferenceCents: LISTED_REFERENCE_CENTS,
        at: LISTED_AT,
        ...overrides,
    });

let container: Container;

describe("RecordListingCommandHandler", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should list the item of that name the account received first", async () => {
        await saved(container, receivedRecord({ purchaseId: LATER_PURCHASE_ID }, LATER_BOUGHT_AT));
        await saved(container, receivedRecord());

        await container.get(RECORD_LISTING_HANDLER).handle(recordListing());

        const rows = await projectionOf(container);
        expect(rows.find((row) => row.status === TradeRecordStatus.LISTED)).toMatchObject({
            purchaseId: PURCHASE_ID,
            depositId: DEPOSIT_ID,
            assetId: ASSET_ID,
            listedCents: LISTED_CENTS,
            listedReferenceCents: LISTED_REFERENCE_CENTS,
        });
    });

    it("Should record the new price of a deposit already listed", async () => {
        const handler = container.get(RECORD_LISTING_HANDLER);
        await handler.handle(recordListing());

        await handler.handle(recordListing({ listedCents: NEW_PRICE_CENTS, at: REPRICED_AT }));

        const [row] = await projectionOf(container);
        expect(row.listedCents).toBe(NEW_PRICE_CENTS);
    });

    it("Should record a price changed back to an earlier one", async () => {
        const handler = container.get(RECORD_LISTING_HANDLER);
        await handler.handle(recordListing());
        await handler.handle(recordListing({ listedCents: NEW_PRICE_CENTS, at: REPRICED_AT }));

        await handler.handle(recordListing({ at: REPRICED_BACK_AT }));

        const [row] = await projectionOf(container);
        expect(row.listedCents).toBe(LISTED_CENTS);
    });

    it("Should record the same listing update delivered twice once", async () => {
        const handler = container.get(RECORD_LISTING_HANDLER);
        await handler.handle(recordListing());
        await handler.handle(recordListing({ listedCents: NEW_PRICE_CENTS, at: REPRICED_AT }));

        await handler.handle(recordListing({ listedCents: NEW_PRICE_CENTS, at: REPRICED_AT }));

        expect(await container.get(TRADE_RECORD_EVENTS_DAO).readAll()).toHaveLength(RECORDED_UNTIL_REPRICED);
    });

    it("Should find an item listed again on a new deposit by its asset id", async () => {
        const record = listedRecord();
        record.cancelListing(fact("cancelled"), "cancelled");
        await saved(container, record);

        await container.get(RECORD_LISTING_HANDLER).handle(recordListing({ depositId: NEW_DEPOSIT_ID }));

        const [row] = await projectionOf(container);
        expect(row).toMatchObject({ status: TradeRecordStatus.LISTED, depositId: NEW_DEPOSIT_ID });
    });

    it("Should open a trade record of unknown origin for an item whose purchase it never saw", async () => {
        await container.get(RECORD_LISTING_HANDLER).handle(recordListing());

        const [row] = await projectionOf(container);
        expect(row).toMatchObject({
            status: TradeRecordStatus.LISTED,
            origin: TradeRecordOrigin.UNKNOWN,
            purchaseCents: null,
        });
    });
});
