import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { COMMAND_BUS } from "@/packages/external/di/packages.identifiers";
import { ItemReceivedEvent } from "@/contexts/shared-kernel/events/item-received.event";
import { TradeLockEndedEvent } from "@/contexts/shared-kernel/events/trade-lock-ended.event";
import { InspectItemCommand } from "@/contexts/delivery/application/inspect-item/inspect-item.command";
import { ON_LOCK_ENDED_INSPECT, ON_RECEIVED_INSPECT } from "@/contexts/delivery/external/di/delivery.identifiers";
import { ACCOUNT_ID, TRADE_ID } from "@/contexts/delivery/domain/__builders__/delivery.builder";
import { OFFER_ID } from "@/contexts/delivery/domain/__builders__/received-offer.builder";

const ITEM = { accountId: ACCOUNT_ID, purchaseId: TRADE_ID, steamOfferId: OFFER_ID };

let container: Container;

describe("Listeners that inspect a received item", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should inspect an item once it is received", async () => {
        const dispatchSpy = jest.spyOn(await container.getAsync(COMMAND_BUS), "dispatch").mockResolvedValue();

        await container.get(ON_RECEIVED_INSPECT).on(new ItemReceivedEvent({ ...ITEM, tradeLockEndsAt: null }));

        expect(dispatchSpy).toHaveBeenCalledWith(new InspectItemCommand(ITEM));
    });

    it("Should not inspect an item received through an unknown offer", async () => {
        const dispatchSpy = jest.spyOn(await container.getAsync(COMMAND_BUS), "dispatch").mockResolvedValue();
        const received = new ItemReceivedEvent({ ...ITEM, steamOfferId: null, tradeLockEndsAt: null });

        await container.get(ON_RECEIVED_INSPECT).on(received);

        expect(dispatchSpy).not.toHaveBeenCalled();
    });

    it("Should inspect an item once its trade lock ends", async () => {
        const dispatchSpy = jest.spyOn(await container.getAsync(COMMAND_BUS), "dispatch").mockResolvedValue();

        await container.get(ON_LOCK_ENDED_INSPECT).on(new TradeLockEndedEvent(ITEM));

        expect(dispatchSpy).toHaveBeenCalledWith(new InspectItemCommand(ITEM));
    });
});
