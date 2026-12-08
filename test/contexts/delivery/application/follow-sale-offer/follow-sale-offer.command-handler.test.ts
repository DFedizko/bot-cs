import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { LOGGER } from "@/packages/external/di/packages.identifiers";
import { FOLLOW_SALE_OFFER_HANDLER, SALE_OFFER_WATCH } from "@/contexts/delivery/external/di/delivery.identifiers";
import { FollowSaleOfferCommand } from "@/contexts/delivery/application/follow-sale-offer/follow-sale-offer.command";
import { watchedSaleOffer } from "../__mocks__/sale-offer.mock";

let container: Container;

describe("FollowSaleOfferCommandHandler", () => {
    beforeEach(() => {
        container = testContainer();
        jest.spyOn(container.get(LOGGER), "log").mockImplementation(() => {});
    });

    it("Should watch the sale offer until it ends", async () => {
        await container.get(FOLLOW_SALE_OFFER_HANDLER).handle(new FollowSaleOfferCommand(watchedSaleOffer()));

        expect(container.get(SALE_OFFER_WATCH).find(watchedSaleOffer().depositId)).toEqual(watchedSaleOffer());
    });

    it("Should log once that it follows the offer, however often it is asked", async () => {
        const loggerSpy = jest.spyOn(container.get(LOGGER), "log");
        const handler = container.get(FOLLOW_SALE_OFFER_HANDLER);
        await handler.handle(new FollowSaleOfferCommand(watchedSaleOffer()));

        await handler.handle(new FollowSaleOfferCommand(watchedSaleOffer()));

        expect(loggerSpy).toHaveBeenCalledTimes(1);
    });
});
