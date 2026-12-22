import { logged } from "@/__builders__/logged.builder";
import { SALE_LOG_EVENTS } from "@/contexts/delivery/application/sale.log-events";
import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { FOLLOW_SALE_OFFER_HANDLER, SALE_OFFER_WATCH } from "@/contexts/delivery/external/di/delivery.identifiers";
import { FollowSaleOfferCommand } from "@/contexts/delivery/application/follow-sale-offer/follow-sale-offer.command";
import { watchedSaleOffer } from "../__mocks__/sale-offer.mock";

let container: Container;

describe("FollowSaleOfferCommandHandler", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should watch the sale offer until it ends", async () => {
        await container.get(FOLLOW_SALE_OFFER_HANDLER).handle(new FollowSaleOfferCommand(watchedSaleOffer()));

        expect(container.get(SALE_OFFER_WATCH).find(watchedSaleOffer().depositId)).toEqual(watchedSaleOffer());
    });

    it("Should log once that it follows the offer, however often it is asked", async () => {
        const handler = container.get(FOLLOW_SALE_OFFER_HANDLER);
        await handler.handle(new FollowSaleOfferCommand(watchedSaleOffer()));

        await handler.handle(new FollowSaleOfferCommand(watchedSaleOffer()));

        expect(logged(container).entriesOf(SALE_LOG_EVENTS.FOLLOWING)).toHaveLength(1);
    });
});
