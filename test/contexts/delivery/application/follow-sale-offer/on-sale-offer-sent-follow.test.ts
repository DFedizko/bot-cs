import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { COMMAND_BUS, LOGGER } from "@/packages/external/di/packages.identifiers";
import { ON_SALE_OFFER_SENT, SALE_OFFER_WATCH } from "@/contexts/delivery/external/di/delivery.identifiers";
import { SaleOfferSentEvent } from "@/contexts/shared-kernel/events/sale-offer-sent.event";
import { FollowSaleOfferCommand } from "@/contexts/delivery/application/follow-sale-offer/follow-sale-offer.command";
import { watchedSaleOffer } from "../__mocks__/sale-offer.mock";

const saleOfferSent = (): SaleOfferSentEvent => new SaleOfferSentEvent(watchedSaleOffer());

let container: Container;

describe("OnSaleOfferSentFollow", () => {
    beforeEach(() => {
        container = testContainer();
        jest.spyOn(container.get(LOGGER), "log").mockImplementation(() => {});
    });

    it("Should dispatch following the sent offer", async () => {
        const dispatchSpy = jest.spyOn(await container.getAsync(COMMAND_BUS), "dispatch").mockResolvedValue();

        await container.get(ON_SALE_OFFER_SENT).on(saleOfferSent());

        expect(dispatchSpy).toHaveBeenCalledWith(new FollowSaleOfferCommand(watchedSaleOffer()));
    });

    it("Should watch the sent offer", async () => {
        await container.getAsync(COMMAND_BUS);

        await container.get(ON_SALE_OFFER_SENT).on(saleOfferSent());

        expect(container.get(SALE_OFFER_WATCH).find(watchedSaleOffer().depositId)).toEqual(watchedSaleOffer());
    });
});
