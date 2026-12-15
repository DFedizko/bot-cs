import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { ASYNC_EVENT_BUS, COMMAND_BUS, LOGGER } from "@/packages/external/di/packages.identifiers";
import { ON_ITEM_SOLD } from "@/contexts/delivery/external/di/delivery.identifiers";
import { ItemSoldEvent } from "@/contexts/shared-kernel/events/item-sold.event";
import { DeliveryStepFailedEvent } from "@/contexts/delivery/application/delivery-step-failed.event";
import { SendSaleOfferCommand } from "@/contexts/delivery/application/send-sale-offer/send-sale-offer.command";
import { BUYER_STEAM_ID, DEPOSIT_ID, saleProps } from "@/contexts/delivery/domain/__builders__/sale.builder";
import { sentOffers } from "../__builders__/delivery-scenario.builder";
import { givenSale } from "./__builders__/selling-scenario.builder";

const DISPATCH_FAILED = "HTTP error 500";

const itemSold = (): ItemSoldEvent => new ItemSoldEvent({ ...saleProps(), reportedAt: null });

let container: Container;

describe("OnItemSoldSendOffer", () => {
    beforeEach(() => {
        container = testContainer();
        jest.spyOn(container.get(LOGGER), "log").mockImplementation(() => {});
        jest.spyOn(container.get(LOGGER), "error").mockImplementation(() => {});
    });

    it("Should dispatch the sending of the sale offer", async () => {
        const dispatchSpy = jest.spyOn(await container.getAsync(COMMAND_BUS), "dispatch").mockResolvedValue();

        await container.get(ON_ITEM_SOLD).on(itemSold());

        expect(dispatchSpy).toHaveBeenCalledWith(new SendSaleOfferCommand(saleProps()));
    });

    it("Should report a failed dispatch instead of throwing", async () => {
        jest.spyOn(await container.getAsync(COMMAND_BUS), "dispatch").mockRejectedValue(new Error(DISPATCH_FAILED));
        const publishSpy = jest.spyOn(container.get(ASYNC_EVENT_BUS), "publish");

        await container.get(ON_ITEM_SOLD).on(itemSold());

        expect(publishSpy).toHaveBeenCalledWith([
            expect.objectContaining({
                name: DeliveryStepFailedEvent.EVENT_NAME,
                payload: { tradeId: DEPOSIT_ID, step: SendSaleOfferCommand.COMMAND_NAME, reason: DISPATCH_FAILED },
            }),
        ]);
    });

    it("Should send the buyer an offer for the sold item", async () => {
        givenSale(container);
        await container.getAsync(COMMAND_BUS);

        await container.get(ON_ITEM_SOLD).on(itemSold());

        expect((await sentOffers(container)).map((offer) => offer.partner)).toEqual([BUYER_STEAM_ID]);
    });
});
