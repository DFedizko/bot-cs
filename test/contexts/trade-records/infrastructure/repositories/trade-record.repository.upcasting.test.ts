import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import {
    TRADE_RECORD_EVENTS_DAO,
    TRADE_RECORD_REPOSITORY,
    TRADE_RECORD_UPCASTERS,
} from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { UpcasterRegistry } from "@/contexts/trade-records/infrastructure/persistence/upcasting/upcaster-registry";
import type { EventUpcaster } from "@/contexts/trade-records/infrastructure/persistence/upcasting/event-upcaster";
import { TradeRecordProjectionMapper } from "@/contexts/trade-records/infrastructure/persistence/trade-record-projection.mapper";
import {
    fact,
    RECEIVED_AT,
    TRADE_LOCK_ENDS_AT,
} from "../../domain/trade-record/__builders__/trade-record-history.builder";
import { boughtRecord } from "../../domain/trade-record/__builders__/trade-record.builder";

const RECEIVED = "trade_record.received";
const OLD_VERSION = 1;
const SECOND = 1000;

const lockEndsInSeconds: EventUpcaster = {
    eventType: RECEIVED,
    fromVersion: OLD_VERSION,
    upcast: ({ lockEndsAtSeconds, ...rest }) => ({ ...rest, tradeLockEndsAt: Number(lockEndsAtSeconds) * SECOND }),
};

const storeOldReceipt = async (container: Container) => {
    const record = boughtRecord();
    const opening = record.toPrimitives();
    const [opened] = record.pullDomainEvents();
    const streamId = opening.id;
    const mapper = { schemaVersion: OLD_VERSION, recordedAt: RECEIVED_AT };
    await container.get(TRADE_RECORD_EVENTS_DAO).append({
        streamId,
        expectedVersion: 0,
        events: [
            {
                streamId,
                streamVersion: 1,
                eventType: opened.name,
                payload: { ...(opened.payload as object) },
                factKey: "purchase:1:opened",
                occurredAt: opened.ocurredAt.getTime(),
                ...mapper,
            },
            {
                streamId,
                streamVersion: 2,
                eventType: RECEIVED,
                payload: { factKey: "purchase:1:received", lockEndsAtSeconds: TRADE_LOCK_ENDS_AT / SECOND },
                factKey: "purchase:1:received",
                occurredAt: RECEIVED_AT,
                ...mapper,
            },
        ],
        projection: TradeRecordProjectionMapper.toRow({ ...opening, version: 1 }, RECEIVED_AT),
    });
    return record.getId();
};

let container: Container;

describe("TradeRecordRepositoryDaoImpl upcasting", () => {
    beforeEach(() => {
        container = testContainer();
        container.rebind(TRADE_RECORD_UPCASTERS).toConstantValue(new UpcasterRegistry([lockEndsInSeconds]));
    });

    it("Should load an event stored in an old shape as its current shape", async () => {
        const id = await storeOldReceipt(container);

        const record = await container.get(TRADE_RECORD_REPOSITORY).findById(id);

        expect(record?.toPrimitives().tradeLockEndsAt).toBe(TRADE_LOCK_ENDS_AT);
    });

    it("Should store new events of that type at its current schema version", async () => {
        const record = boughtRecord();
        await container.get(TRADE_RECORD_REPOSITORY).save(record);
        record.receive(fact("received"), null);

        await container.get(TRADE_RECORD_REPOSITORY).save(record);

        const stream = await container.get(TRADE_RECORD_EVENTS_DAO).readStream(record.getId().getValue());
        expect(stream.map(({ eventType, schemaVersion }) => [eventType, schemaVersion])).toEqual([
            ["trade_record.opened", OLD_VERSION],
            [RECEIVED, OLD_VERSION + 1],
        ]);
    });
});
