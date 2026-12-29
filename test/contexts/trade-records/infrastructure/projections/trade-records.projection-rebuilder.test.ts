import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { CLOCK } from "@/packages/external/di/packages.identifiers";
import { ClockFakeAdapter } from "@/packages/external/clock/clock.fake-adapter";
import { TradeRecord } from "@/contexts/trade-records/domain/trade-record/trade-record";
import { TradeRecordProjectionMapper } from "@/contexts/trade-records/infrastructure/persistence/trade-record-projection.mapper";
import {
    TRADE_RECORD_EVENT_MAPPER,
    TRADE_RECORD_EVENTS_DAO,
    TRADE_RECORD_REPOSITORY,
    TRADE_RECORDS_PROJECTION_DAO,
    TRADE_RECORDS_REBUILDER,
} from "@/contexts/trade-records/external/di/trade-records.identifiers";
import {
    ASSET_ID,
    CREDITED_CENTS,
    DEPOSIT_ID,
    fact,
    LISTED_CENTS,
    LISTED_REFERENCE_CENTS,
    RECORD_ID,
    SALE_CENTS,
    SALE_REFERENCE_CENTS,
    SOLD_AT,
} from "../../domain/trade-record/__builders__/trade-record-history.builder";
import { listedRecord, receivedRecord } from "../../domain/trade-record/__builders__/trade-record.builder";
import { fullItemDetails, itemDetails } from "@/contexts/shared-kernel/domain/__builders__/item-details.builder";
import { version1Events } from "../persistence/__mocks__/version-1-events.mock";

const NEW_DEPOSIT_ID = DEPOSIT_ID + 1;
const OTHER_PURCHASE_ID = 900000018;
const MINUTE_MS = 60_000;

const saveTrades = async (container: Container, clock: ClockFakeAdapter) => {
    const repository = container.get(TRADE_RECORD_REPOSITORY);
    const credited = listedRecord();
    await repository.save(credited);
    clock.advance(MINUTE_MS);
    credited.sell(fact("sold"), SALE_CENTS, SALE_REFERENCE_CENTS);
    credited.startReversalWindow(fact("reversible"), null);
    credited.credit(fact("credited"), CREDITED_CENTS);
    await repository.save(credited);
    clock.advance(MINUTE_MS);
    await repository.save(receivedRecord({ purchaseId: OTHER_PURCHASE_ID }));
};

const saveVersion1Trade = async () => {
    const mapper = container.get(TRADE_RECORD_EVENT_MAPPER);
    const events = version1Events();
    const history = events.map((row) => mapper.toEvent(row));
    const projection = TradeRecordProjectionMapper.toRow(
        TradeRecord.fromHistory(RECORD_ID, history).toPrimitives(),
        SOLD_AT,
    );
    await container
        .get(TRADE_RECORD_EVENTS_DAO)
        .append({ streamId: RECORD_ID.getValue(), expectedVersion: 0, events, projection });
};

const sellAgainAfterReturn = async () => {
    const repository = container.get(TRADE_RECORD_REPOSITORY);
    const returned = await repository.getByDepositId(DEPOSIT_ID);
    returned.cancelListing(fact("came back"), "timed_out");
    returned.list(fact("listed again"), {
        depositId: NEW_DEPOSIT_ID,
        assetId: ASSET_ID,
        listedCents: LISTED_CENTS,
        listedReferenceCents: LISTED_REFERENCE_CENTS,
    });
    returned.sell(fact("sold again"), SALE_CENTS, SALE_REFERENCE_CENTS);
    await repository.save(returned);
};

let container: Container;

describe("TradeRecordsProjectionRebuilder", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should rebuild from the events alone the same projection the saves wrote inline", async () => {
        const clock = new ClockFakeAdapter();
        container.rebind(CLOCK).toConstantValue(clock);
        await saveTrades(container, clock);
        const inline = await container.get(TRADE_RECORDS_PROJECTION_DAO).readAll();

        await container.get(TRADE_RECORDS_REBUILDER).rebuild();

        expect(await container.get(TRADE_RECORDS_PROJECTION_DAO).readAll()).toEqual(inline);
    });

    it("Should rebuild the same projection from events stored before and after the reference prices existed", async () => {
        await saveVersion1Trade();
        await sellAgainAfterReturn();
        const inline = await container.get(TRADE_RECORDS_PROJECTION_DAO).readAll();

        await container.get(TRADE_RECORDS_REBUILDER).rebuild();

        expect(await container.get(TRADE_RECORDS_PROJECTION_DAO).readAll()).toEqual(inline);
    });

    it("Should rebuild the same details of a described item", async () => {
        const record = receivedRecord();
        record.describeItem(fact("described"), fullItemDetails());
        await container.get(TRADE_RECORD_REPOSITORY).save(record);
        const inline = await container.get(TRADE_RECORDS_PROJECTION_DAO).readAll();

        await container.get(TRADE_RECORDS_REBUILDER).rebuild();

        expect(inline).toEqual([expect.objectContaining(fullItemDetails())]);
        expect(await container.get(TRADE_RECORDS_PROJECTION_DAO).readAll()).toEqual(inline);
    });

    it("Should leave unknown the details of a trade stored before they existed", async () => {
        await saveVersion1Trade();

        await container.get(TRADE_RECORDS_REBUILDER).rebuild();

        expect(await container.get(TRADE_RECORDS_PROJECTION_DAO).readAll()).toEqual([
            expect.objectContaining(itemDetails()),
        ]);
    });

    it("Should bring back a projection row that was lost", async () => {
        const clock = new ClockFakeAdapter();
        container.rebind(CLOCK).toConstantValue(clock);
        await saveTrades(container, clock);
        const inline = await container.get(TRADE_RECORDS_PROJECTION_DAO).readAll();
        await container.get(TRADE_RECORDS_PROJECTION_DAO).replaceAll([]);

        await container.get(TRADE_RECORDS_REBUILDER).rebuild();

        expect(await container.get(TRADE_RECORDS_PROJECTION_DAO).readAll()).toEqual(inline);
    });
});
