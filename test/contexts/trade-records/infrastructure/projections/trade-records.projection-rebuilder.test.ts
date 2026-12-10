import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { CLOCK } from "@/packages/external/di/packages.identifiers";
import { ClockFakeAdapter } from "@/packages/external/clock/clock.fake-adapter";
import {
    TRADE_RECORD_REPOSITORY,
    TRADE_RECORDS_PROJECTION_DAO,
    TRADE_RECORDS_REBUILDER,
} from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { CREDITED_CENTS, fact, SALE_CENTS } from "../../domain/trade-record/__builders__/trade-record-history.builder";
import { listedRecord, receivedRecord } from "../../domain/trade-record/__builders__/trade-record.builder";

const OTHER_PURCHASE_ID = 391827365;
const MINUTE_MS = 60_000;

const saveTrades = async (container: Container, clock: ClockFakeAdapter) => {
    const repository = container.get(TRADE_RECORD_REPOSITORY);
    const credited = listedRecord();
    await repository.save(credited);
    clock.advance(MINUTE_MS);
    credited.sell(fact("sold"), SALE_CENTS);
    credited.startReversalWindow(fact("reversible"), null);
    credited.credit(fact("credited"), CREDITED_CENTS);
    await repository.save(credited);
    clock.advance(MINUTE_MS);
    await repository.save(receivedRecord({ purchaseId: OTHER_PURCHASE_ID }));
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
