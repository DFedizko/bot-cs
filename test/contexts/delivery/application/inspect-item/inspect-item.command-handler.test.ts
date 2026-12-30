import type { Container } from "inversify";
import { logged } from "@/__builders__/logged.builder";
import { testContainer } from "@/__builders__/test-container.builder";
import { ASYNC_EVENT_BUS } from "@/packages/external/di/packages.identifiers";
import { ItemInspectedEvent } from "@/contexts/shared-kernel/events/item-inspected.event";
import { INSPECT_ITEM_HANDLER } from "@/contexts/delivery/external/di/delivery.identifiers";
import { InspectItemCommand } from "@/contexts/delivery/application/inspect-item/inspect-item.command";
import { DELIVERY_LOG_EVENTS } from "@/contexts/delivery/application/delivery.log-events";
import { ACCOUNT_ID, TRADE_ID } from "@/contexts/delivery/domain/__builders__/delivery.builder";
import { OFFER_ID } from "@/contexts/delivery/domain/__builders__/received-offer.builder";
import type { SteamFakeScenario } from "@/contexts/delivery/external/steam/steam-trade-session.fake-adapter";
import { inspectedItem, steamProperties } from "@/contexts/delivery/__builders__/steam-asset-properties.builder";
import { givenDelivery } from "../__builders__/delivery-scenario.builder";

const inspectItem = (steam: SteamFakeScenario): Promise<void> =>
    givenDelivery(container, { steam }).then(() =>
        container
            .get(INSPECT_ITEM_HANDLER)
            .handle(new InspectItemCommand({ accountId: ACCOUNT_ID, purchaseId: TRADE_ID, steamOfferId: OFFER_ID })),
    );

let container: Container;

describe("InspectItemCommandHandler", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should announce the pattern, the exact float and the paint index Steam shows", async () => {
        const publishSpy = jest.spyOn(container.get(ASYNC_EVENT_BUS), "publish");

        await inspectItem({ itemProperties: steamProperties() });

        expect(publishSpy.mock.calls.flatMap(([events]) => events)).toEqual([
            expect.objectContaining({
                name: ItemInspectedEvent.EVENT_NAME,
                payload: { accountId: ACCOUNT_ID, purchaseId: TRADE_ID, ...inspectedItem() },
            }),
        ]);
    });

    it("Should log what it found", async () => {
        await inspectItem({ itemProperties: steamProperties() });

        expect(logged(container).entriesOf(DELIVERY_LOG_EVENTS.ITEM_INSPECTED)).toEqual([
            expect.objectContaining({ level: "info", fields: { tradeId: TRADE_ID, ...inspectedItem() } }),
        ]);
    });

    it("Should announce nothing when Steam shows nothing about the item", async () => {
        const publishSpy = jest.spyOn(container.get(ASYNC_EVENT_BUS), "publish");

        await inspectItem({ itemProperties: [] });

        expect(publishSpy).not.toHaveBeenCalled();
        expect(logged(container).entriesOf(DELIVERY_LOG_EVENTS.NOT_INSPECTED)).toHaveLength(1);
    });

    it("Should only log a failed reading, never throw it", async () => {
        const publishSpy = jest.spyOn(container.get(ASYNC_EVENT_BUS), "publish");

        await inspectItem({ inspectionFails: true });

        expect(publishSpy).not.toHaveBeenCalled();
        expect(logged(container).entriesOf(DELIVERY_LOG_EVENTS.INSPECTION_FAILED)).toEqual([
            expect.objectContaining({ level: "warn", fields: { tradeId: TRADE_ID } }),
        ]);
    });
});
