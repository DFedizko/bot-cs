import { UpcasterRegistry } from "@/packages/infrastructure/event-sourcing/upcaster-registry";
import type { EventUpcaster, UpcastableEvent } from "@/packages/infrastructure/event-sourcing/event-upcaster";

type StoredOrderEvent = UpcastableEvent & { streamId: string };

const SHIPPED = "order.shipped";
const PAID = "order.paid";
const FIRST_VERSION = 1;
const SECOND = 1000;

const shippedInSeconds: EventUpcaster = {
    eventType: SHIPPED,
    fromVersion: 1,
    upcast: ({ shippedAtSeconds, ...rest }) => ({ ...rest, shippedAt: Number(shippedAtSeconds) * SECOND }),
};
const shippedRenamed: EventUpcaster = {
    eventType: SHIPPED,
    fromVersion: 2,
    upcast: ({ shippedAt, ...rest }) => ({ ...rest, dispatchedAt: shippedAt }),
};

const storedShipment = (schemaVersion: number, payload: Record<string, unknown>): StoredOrderEvent => ({
    streamId: "order-42",
    eventType: SHIPPED,
    schemaVersion,
    payload,
});

describe("UpcasterRegistry", () => {
    it("Should turn an old stored shape into the current one", () => {
        const registry = new UpcasterRegistry([shippedInSeconds]);

        const upcast = registry.upcast(storedShipment(1, { shippedAtSeconds: 60 }));

        expect(upcast).toEqual(storedShipment(2, { shippedAt: 60_000 }));
    });

    it("Should chain every upcaster from the stored version to the current one", () => {
        const registry = new UpcasterRegistry([shippedRenamed, shippedInSeconds]);

        const upcast = registry.upcast(storedShipment(1, { shippedAtSeconds: 60 }));

        expect(upcast).toEqual(storedShipment(3, { dispatchedAt: 60_000 }));
    });

    it("Should leave an event already in its current shape as it is", () => {
        const registry = new UpcasterRegistry([shippedInSeconds]);
        const current = storedShipment(2, { shippedAt: 60_000 });

        expect(registry.upcast(current)).toEqual(current);
    });

    it("Should give the version new events of a type are written at", () => {
        const registry = new UpcasterRegistry([shippedRenamed, shippedInSeconds]);

        expect([registry.currentVersionOf(SHIPPED), registry.currentVersionOf(PAID)]).toEqual([3, FIRST_VERSION]);
    });
});
