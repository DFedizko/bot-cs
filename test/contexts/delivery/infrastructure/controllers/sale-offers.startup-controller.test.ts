import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { ASYNC_EVENT_BUS, COMMAND_BUS, LOGGER } from "@/packages/external/di/packages.identifiers";
import {
    CSG_DELIVERY_HTTP,
    SALE_OFFER_WATCH,
    SALE_OFFERS_STARTUP_CONTROLLER,
} from "@/contexts/delivery/external/di/delivery.identifiers";
import type { TradeStatus } from "@/contexts/delivery/infrastructure/http/csgoempire/types/trade-status";
import { STEAM_OFFER_STATE, type SteamTradeOffer } from "@/contexts/delivery/infrastructure/steam/steam-trade-offer";
import type { GetActiveTradesDeposit } from "@/contexts/delivery/infrastructure/http/csgoempire/get-active-trades";
import { SaleOfferAcceptedEvent } from "@/contexts/shared-kernel/events/sale-offer-accepted.event";
import { SaleOfferSentEvent } from "@/contexts/shared-kernel/events/sale-offer-sent.event";
import { ACCOUNT_ID } from "@/contexts/delivery/domain/__builders__/delivery.builder";
import { DEPOSIT_ID } from "@/contexts/delivery/domain/__builders__/sale.builder";
import { tradeDeposit } from "../../external/http/csgoempire/__mocks__/trade-deposit.mock";
import { publishedNames, sentOffers, steamSession } from "../../application/__builders__/delivery-scenario.builder";
import { givenSale } from "../../application/send-sale-offer/__builders__/selling-scenario.builder";
import { ourSaleOffer, depositIn } from "../../application/check-sale-offer/__builders__/followed-sale.builder";
import { SALE_OFFER_ID } from "../../application/__mocks__/sale-offer.mock";

const SENT: TradeStatus = 5;
const CANCELED: TradeStatus = 8;
const COMPLETED_BUT_REVERSIBLE: TradeStatus = 13;
const OLDER_OFFER_ID = "7555000100";

const restartWith = async (deposits: GetActiveTradesDeposit[], offers: SteamTradeOffer[]): Promise<void> => {
    givenSale(container, { deposits, offers });
    await container.getAsync(COMMAND_BUS);
};

const resume = async (): Promise<void> => (await container.getAsync(SALE_OFFERS_STARTUP_CONTROLLER)).resume(ACCOUNT_ID);

const ourOfferState = async (id = SALE_OFFER_ID): Promise<number | undefined> =>
    (await sentOffers(container)).find((offer) => offer.id === id)?.state;

let container: Container;

describe("SaleOffersStartupController", () => {
    beforeEach(() => {
        container = testContainer();
        jest.spyOn(container.get(LOGGER), "log").mockImplementation(() => {});
        jest.spyOn(container.get(LOGGER), "error").mockImplementation(() => {});
    });

    it("Should ask Steam nothing while the marketplace shows no deposit", async () => {
        await restartWith([], []);
        const listSpy = jest.spyOn(steamSession(container), "getSentOffersSince");

        await resume();

        expect(listSpy).not.toHaveBeenCalled();
    });

    it("Should follow an offer sent before the restart", async () => {
        await restartWith([depositIn(SENT)], [ourSaleOffer()]);

        await resume();

        expect(container.get(SALE_OFFER_WATCH).find(DEPOSIT_ID)?.tradeOfferId).toBe(SALE_OFFER_ID);
    });

    it("Should cancel at once an offer whose trade the marketplace cancelled while we were down", async () => {
        await restartWith([depositIn(CANCELED)], [ourSaleOffer()]);

        await resume();

        expect(await ourOfferState()).toBe(STEAM_OFFER_STATE.CANCELED);
    });

    it("Should announce an offer the buyer accepted while we were down", async () => {
        await restartWith([depositIn(COMPLETED_BUT_REVERSIBLE)], [ourSaleOffer({ state: STEAM_OFFER_STATE.ACCEPTED })]);
        const publishSpy = jest.spyOn(container.get(ASYNC_EVENT_BUS), "publish");

        await resume();

        expect(publishedNames(publishSpy)).toContain(SaleOfferAcceptedEvent.EVENT_NAME);
    });

    it("Should send the offer of a sold item that has none yet", async () => {
        await restartWith([tradeDeposit()], []);

        await resume();

        expect((await sentOffers(container)).map((offer) => offer.state)).toEqual([STEAM_OFFER_STATE.ACTIVE]);
    });

    it("Should announce again an offer sent but not yet marked as sent", async () => {
        await restartWith([tradeDeposit()], [ourSaleOffer()]);
        const publishSpy = jest.spyOn(container.get(ASYNC_EVENT_BUS), "publish");

        await resume();

        expect(publishSpy).toHaveBeenCalledWith([
            expect.objectContaining({ name: SaleOfferSentEvent.EVENT_NAME, payload: expect.anything() }),
        ]);
    });

    it("Should confirm an offer a crash left unconfirmed", async () => {
        await restartWith([tradeDeposit()], [ourSaleOffer({ state: STEAM_OFFER_STATE.CREATED_NEEDS_CONFIRMATION })]);

        await resume();

        expect(await ourOfferState()).toBe(STEAM_OFFER_STATE.ACTIVE);
    });

    it("Should follow the open offer rather than an older declined one", async () => {
        await restartWith(
            [depositIn(SENT)],
            [ourSaleOffer({ id: OLDER_OFFER_ID, state: STEAM_OFFER_STATE.DECLINED }), ourSaleOffer()],
        );

        await resume();

        expect(container.get(SALE_OFFER_WATCH).find(DEPOSIT_ID)?.tradeOfferId).toBe(SALE_OFFER_ID);
    });

    it("Should follow the latest offer when none is open", async () => {
        await restartWith(
            [depositIn(SENT)],
            [
                ourSaleOffer({ state: STEAM_OFFER_STATE.DECLINED }),
                ourSaleOffer({ id: OLDER_OFFER_ID, state: STEAM_OFFER_STATE.DECLINED }),
            ],
        );

        await resume();

        expect(container.get(SALE_OFFER_WATCH).find(DEPOSIT_ID)?.tradeOfferId).toBe(SALE_OFFER_ID);
    });

    it("Should log and carry on when the marketplace cannot be read", async () => {
        await restartWith([], []);
        jest.spyOn(container.get(CSG_DELIVERY_HTTP), "getActiveTrades").mockRejectedValue(new Error("HTTP error 503"));
        const loggerSpy = jest.spyOn(container.get(LOGGER), "log");

        await resume();

        expect(loggerSpy).toHaveBeenCalledWith(expect.stringContaining("HTTP error 503"));
    });
});
