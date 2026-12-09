import { UpcasterRegistry } from "@/contexts/trade-records/infrastructure/persistence/upcasting/upcaster-registry";
import type { EventUpcaster } from "@/contexts/trade-records/infrastructure/persistence/upcasting/event-upcaster";
import type { TradeRecordEventRow } from "@/contexts/trade-records/infrastructure/daos/trade-record-event.row";

const RECEIVED = "trade_record.received";
const SOLD = "trade_record.sold";
const FIRST_VERSION = 1;

const lockEndsInSeconds: EventUpcaster = {
    eventType: RECEIVED,
    fromVersion: 1,
    upcast: ({ lockEndsAtSeconds, ...rest }) => ({ ...rest, tradeLockEndsAt: Number(lockEndsAtSeconds) * 1000 }),
};
const lockEndsRenamed: EventUpcaster = {
    eventType: RECEIVED,
    fromVersion: 2,
    upcast: ({ tradeLockEndsAt, ...rest }) => ({ ...rest, lockEndsAt: tradeLockEndsAt }),
};

const storedReceipt = (schemaVersion: number, payload: Record<string, unknown>): TradeRecordEventRow => ({
    streamId: "0193a0a0-0000-7000-8000-000000000001",
    streamVersion: 2,
    eventType: RECEIVED,
    schemaVersion,
    payload,
    factKey: "purchase:1:received",
    occurredAt: 1,
    recordedAt: 2,
});

describe("UpcasterRegistry", () => {
    it("Should turn an old stored shape into the current one", () => {
        const registry = new UpcasterRegistry([lockEndsInSeconds]);

        const upcast = registry.upcast(storedReceipt(1, { factKey: "f", lockEndsAtSeconds: 60 }));

        expect(upcast).toMatchObject({ schemaVersion: 2, payload: { factKey: "f", tradeLockEndsAt: 60_000 } });
    });

    it("Should chain every upcaster from the stored version to the current one", () => {
        const registry = new UpcasterRegistry([lockEndsRenamed, lockEndsInSeconds]);

        const upcast = registry.upcast(storedReceipt(1, { factKey: "f", lockEndsAtSeconds: 60 }));

        expect(upcast).toMatchObject({ schemaVersion: 3, payload: { factKey: "f", lockEndsAt: 60_000 } });
    });

    it("Should leave an event already in its current shape as it is", () => {
        const registry = new UpcasterRegistry([lockEndsInSeconds]);
        const current = storedReceipt(2, { factKey: "f", tradeLockEndsAt: 60_000 });

        expect(registry.upcast(current)).toEqual(current);
    });

    it("Should give the version new events of a type are written at", () => {
        const registry = new UpcasterRegistry([lockEndsRenamed, lockEndsInSeconds]);

        expect([registry.currentVersionOf(RECEIVED), registry.currentVersionOf(SOLD)]).toEqual([3, FIRST_VERSION]);
    });
});
