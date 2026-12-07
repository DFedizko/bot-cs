import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { ASYNC_EVENT_BUS, LOGGER } from "@/packages/external/di/packages.identifiers";
import { SEND_SALE_OFFER_HANDLER } from "@/contexts/delivery/external/di/delivery.identifiers";
import { STEAM_OFFER_STATE } from "@/contexts/delivery/infrastructure/steam/steam-trade-offer";
import { SaleOfferSentEvent } from "@/contexts/shared-kernel/events/sale-offer-sent.event";
import { BUYER_STEAM_ID } from "@/contexts/delivery/domain/__builders__/sale.builder";
import { steamEconItem, steamTradeOffer } from "../../external/steam/__mocks__/steam-trade-offer.mock";
import { sentOffers, steamSession } from "../__builders__/delivery-scenario.builder";
import { sendSaleOfferCommand } from "../__mocks__/send-sale-offer-command.mock";
import { restartOf } from "../__builders__/restart.builder";
import { givenSale } from "./__builders__/selling-scenario.builder";

const DECLINED_OFFER_ID = "7555000222";
const FIRST_NEW_OFFER_ID = "8000000001";

const declinedOffer = () =>
    steamTradeOffer({
        id: DECLINED_OFFER_ID,
        partner: BUYER_STEAM_ID,
        state: STEAM_OFFER_STATE.DECLINED,
        isOurOffer: true,
        itemsToGive: [steamEconItem()],
        itemsToReceive: [],
    });

const resend = (replacesOfferId = DECLINED_OFFER_ID): Promise<void> =>
    container.get(SEND_SALE_OFFER_HANDLER).handle(sendSaleOfferCommand({ replacesOfferId }));

const openOfferIds = async (): Promise<string[]> =>
    (await sentOffers(container)).filter((offer) => offer.state === STEAM_OFFER_STATE.ACTIVE).map((offer) => offer.id);

let container: Container;

describe("SendSaleOfferCommandHandler re-sending a declined offer", () => {
    beforeEach(() => {
        container = testContainer();
        jest.spyOn(container.get(LOGGER), "log").mockImplementation(() => {});
        jest.spyOn(container.get(LOGGER), "error").mockImplementation(() => {});
    });

    it("Should send the buyer a new offer in place of the declined one", async () => {
        givenSale(container, { offers: [declinedOffer()] });

        await resend();

        expect(await openOfferIds()).toEqual([FIRST_NEW_OFFER_ID]);
    });

    it("Should announce the new offer as sent", async () => {
        givenSale(container, { offers: [declinedOffer()] });
        const publishSpy = jest.spyOn(container.get(ASYNC_EVENT_BUS), "publish");

        await resend();

        const [[[event]]] = publishSpy.mock.calls;
        expect(event).toBeInstanceOf(SaleOfferSentEvent);
        expect(event.payload).toMatchObject({ tradeOfferId: FIRST_NEW_OFFER_ID });
    });

    it("Should send a new offer even when it sent the declined offer itself", async () => {
        givenSale(container);
        await container.get(SEND_SALE_OFFER_HANDLER).handle(sendSaleOfferCommand());
        steamSession(container).settle(FIRST_NEW_OFFER_ID, STEAM_OFFER_STATE.DECLINED);

        await resend(FIRST_NEW_OFFER_ID);

        expect(await openOfferIds()).toHaveLength(1);
    });

    it("Should resume the new offer when the re-send is dispatched twice", async () => {
        givenSale(container, { offers: [declinedOffer()] });
        await resend();
        const sendSpy = jest.spyOn(steamSession(container), "sendOffer");

        await resend();

        expect(sendSpy).not.toHaveBeenCalled();
    });

    it("Should resume the new offer after a restart forgot it", async () => {
        givenSale(container, { offers: [declinedOffer()] });
        await resend();
        const restarted = restartOf(container);

        await restarted.get(SEND_SALE_OFFER_HANDLER).handle(sendSaleOfferCommand());

        expect(await openOfferIds()).toEqual([FIRST_NEW_OFFER_ID]);
    });
});
