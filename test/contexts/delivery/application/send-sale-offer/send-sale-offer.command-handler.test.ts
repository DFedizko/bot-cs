import { alertsOf } from "@/__builders__/alerts.builder";
import { SALE_ALERT, SALE_LOG_EVENTS } from "@/contexts/delivery/application/sale.log-events";
import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { ASYNC_EVENT_BUS } from "@/packages/external/di/packages.identifiers";
import { CLOCK, SALE_OFFERS, SEND_SALE_OFFER_HANDLER } from "@/contexts/delivery/external/di/delivery.identifiers";
import { ClockFakeAdapter } from "@/contexts/delivery/external/scheduling/clock.fake-adapter";
import { STEAM_OFFER_STATE } from "@/contexts/delivery/infrastructure/steam/steam-trade-offer";
import { SaleOfferSentEvent } from "@/contexts/shared-kernel/events/sale-offer-sent.event";
import { SaleOfferNotSentEvent } from "@/contexts/delivery/application/send-sale-offer/sale-offer-not-sent.event";
import { SaleOfferNotSentReason } from "@/contexts/delivery/application/send-sale-offer/sale-offer-not-sent-reason";
import { SentOfferStatus } from "@/contexts/delivery/domain/sale-offer-verification/sent-offer-status";
import { ACCOUNT_ID, ASSET_ID } from "@/contexts/delivery/domain/__builders__/delivery.builder";
import {
    BUYER_STEAM_ID,
    DEADLINE,
    DEPOSIT_ID,
    STRANGER_STEAM_ID,
} from "@/contexts/delivery/domain/__builders__/sale.builder";
import { sentOfferProps } from "@/contexts/delivery/domain/__builders__/sent-offer.builder";
import { steamEconItem, steamTradeOffer } from "../../external/steam/__mocks__/steam-trade-offer.mock";
import { publishedNames, sentOffers, steamSession } from "../__builders__/delivery-scenario.builder";
import { sendSaleOfferCommand } from "../__mocks__/send-sale-offer-command.mock";
import { givenSale } from "./__builders__/selling-scenario.builder";

const PENDING_OFFER_ID = "7555000111";
const SEND_FAILURE = "OfferLimitExceeded";

const sendSaleOffer = (container: Container): Promise<void> =>
    container.get(SEND_SALE_OFFER_HANDLER).handle(sendSaleOfferCommand());

const pendingSaleOffer = () =>
    steamTradeOffer({
        id: PENDING_OFFER_ID,
        partner: BUYER_STEAM_ID,
        state: STEAM_OFFER_STATE.CREATED_NEEDS_CONFIRMATION,
        isOurOffer: true,
        itemsToGive: [steamEconItem()],
        itemsToReceive: [],
    });

let container: Container;

describe("SendSaleOfferCommandHandler", () => {
    beforeEach(() => {
        container = testContainer();
    });

    describe("When the sale waits for our offer", () => {
        it("Should send the buyer one offer giving exactly the sold item and asking nothing", async () => {
            givenSale(container);

            await sendSaleOffer(container);

            const offers = await sentOffers(container);
            expect(offers).toEqual([
                expect.objectContaining({
                    partner: BUYER_STEAM_ID,
                    itemsToGive: [steamEconItem()],
                    itemsToReceive: [],
                }),
            ]);
        });

        it("Should confirm the sent offer with the mobile authenticator", async () => {
            givenSale(container);

            await sendSaleOffer(container);

            const [offer] = await sentOffers(container);
            expect(offer.state).toBe(STEAM_OFFER_STATE.ACTIVE);
        });

        it("Should confirm only the offer it sent", async () => {
            givenSale(container);
            const confirmSpy = jest.spyOn(steamSession(container), "confirmOffer");

            await sendSaleOffer(container);

            const [offer] = await sentOffers(container);
            expect(confirmSpy.mock.calls).toEqual([[offer.id]]);
        });

        it("Should announce the sent offer", async () => {
            givenSale(container);
            const publishSpy = jest.spyOn(container.get(ASYNC_EVENT_BUS), "publish");

            await sendSaleOffer(container);

            const [offer] = await sentOffers(container);
            const [[[event]]] = publishSpy.mock.calls;
            expect(event).toBeInstanceOf(SaleOfferSentEvent);
            expect(event.payload).toEqual({ accountId: ACCOUNT_ID, depositId: DEPOSIT_ID, tradeOfferId: offer.id });
        });

        it("Should not confirm an offer Steam sent without asking for a confirmation", async () => {
            givenSale(container, { steam: { sendWithoutConfirmation: true } });
            const confirmSpy = jest.spyOn(steamSession(container), "confirmOffer");

            await sendSaleOffer(container);

            expect(confirmSpy).not.toHaveBeenCalled();
        });

        it("Should still announce an offer sent without a confirmation", async () => {
            givenSale(container, { steam: { sendWithoutConfirmation: true } });
            const publishSpy = jest.spyOn(container.get(ASYNC_EVENT_BUS), "publish");

            await sendSaleOffer(container);

            expect(publishedNames(publishSpy)).toEqual([SaleOfferSentEvent.EVENT_NAME]);
        });
    });

    describe("Idempotency", () => {
        it("Should send a single offer when the same sale arrives twice", async () => {
            givenSale(container);

            await sendSaleOffer(container);
            await sendSaleOffer(container);

            expect(await sentOffers(container)).toHaveLength(1);
        });

        it("Should send a single offer when the same sale arrives twice at once", async () => {
            givenSale(container);

            await Promise.all([sendSaleOffer(container), sendSaleOffer(container)]);

            expect(await sentOffers(container)).toHaveLength(1);
        });

        it("Should send a single offer when Steam's list of sent offers lags behind", async () => {
            givenSale(container);
            jest.spyOn(container.get(SALE_OFFERS), "listSentSince").mockResolvedValue([]);
            const sendSpy = jest.spyOn(steamSession(container), "sendOffer");

            await sendSaleOffer(container);
            await sendSaleOffer(container);

            expect(sendSpy).toHaveBeenCalledTimes(1);
        });

        it("Should confirm an offer that was sent but never confirmed instead of sending another", async () => {
            givenSale(container, { offers: [pendingSaleOffer()] });
            const sendSpy = jest.spyOn(steamSession(container), "sendOffer");

            await sendSaleOffer(container);

            expect(sendSpy).not.toHaveBeenCalled();
            expect(await steamSession(container).getOfferState(PENDING_OFFER_ID)).toBe(STEAM_OFFER_STATE.ACTIVE);
        });

        it("Should announce an offer it resumed", async () => {
            givenSale(container, { offers: [pendingSaleOffer()] });
            const publishSpy = jest.spyOn(container.get(ASYNC_EVENT_BUS), "publish");

            await sendSaleOffer(container);

            const [[[event]]] = publishSpy.mock.calls;
            expect(event.payload).toMatchObject({ tradeOfferId: PENDING_OFFER_ID });
        });
    });

    describe("When the offer read back from Steam is not the one we meant", () => {
        const tamperedOffer = () => {
            jest.spyOn(container.get(SALE_OFFERS), "getSent").mockResolvedValue({
                ...sentOfferProps({ partnerSteamId: STRANGER_STEAM_ID, status: SentOfferStatus.NEEDS_CONFIRMATION }),
                itemsToGive: [...sentOfferProps().itemsToGive],
                itemsToReceive: [],
            });
        };

        it("Should not confirm it", async () => {
            givenSale(container);
            tamperedOffer();
            const confirmSpy = jest.spyOn(steamSession(container), "confirmOffer");

            await sendSaleOffer(container);

            expect(confirmSpy).not.toHaveBeenCalled();
        });

        it("Should name the offer it left unconfirmed", async () => {
            givenSale(container);
            tamperedOffer();
            const publishSpy = jest.spyOn(container.get(ASYNC_EVENT_BUS), "publish");

            await sendSaleOffer(container);

            const [offer] = await sentOffers(container);
            const [[[event]]] = publishSpy.mock.calls;
            expect(event.payload).toMatchObject({ details: expect.arrayContaining([`offer ${offer.id}`]) });
        });

        it("Should report it was not sent, with the reasons", async () => {
            givenSale(container);
            tamperedOffer();
            const publishSpy = jest.spyOn(container.get(ASYNC_EVENT_BUS), "publish");

            await sendSaleOffer(container);

            const [[[event]]] = publishSpy.mock.calls;
            expect(event).toBeInstanceOf(SaleOfferNotSentEvent);
            expect(event.payload).toMatchObject({
                reason: SaleOfferNotSentReason.SENT_OFFER_REJECTED,
                details: expect.arrayContaining(["unexpected_partner"]),
            });
        });
    });

    it("Should not confirm when the deadline gets too close while sending", async () => {
        const clock = new ClockFakeAdapter();
        container.rebind(CLOCK).toConstantValue(clock);
        givenSale(container);
        const session = steamSession(container);
        const send = session.sendOffer.bind(session);
        jest.spyOn(session, "sendOffer").mockImplementation(async (offer) => {
            clock.advance(Date.parse(DEADLINE) - clock.now());
            return send(offer);
        });
        const confirmSpy = jest.spyOn(session, "confirmOffer");

        await sendSaleOffer(container);

        expect(confirmSpy).not.toHaveBeenCalled();
    });

    describe("When Steam fails", () => {
        it("Should report the failure instead of throwing", async () => {
            givenSale(container);
            jest.spyOn(steamSession(container), "sendOffer").mockRejectedValue(new Error(SEND_FAILURE));
            const publishSpy = jest.spyOn(container.get(ASYNC_EVENT_BUS), "publish");

            await sendSaleOffer(container);

            const [[[event]]] = publishSpy.mock.calls;
            expect(event.payload).toMatchObject({
                reason: SaleOfferNotSentReason.STEP_FAILED,
                details: [SEND_FAILURE],
            });
        });

        it("Should not throw when even the report can't be published", async () => {
            givenSale(container);
            jest.spyOn(steamSession(container), "sendOffer").mockRejectedValue(new Error(SEND_FAILURE));
            jest.spyOn(container.get(ASYNC_EVENT_BUS), "publish").mockRejectedValue(new Error(SEND_FAILURE));

            const sending = sendSaleOffer(container);

            await expect(sending).resolves.toBeUndefined();
        });

        it("Should raise an alert", async () => {
            givenSale(container);
            jest.spyOn(steamSession(container), "sendOffer").mockRejectedValue(new Error(SEND_FAILURE));

            await sendSaleOffer(container);

            expect(alertsOf(container, SALE_ALERT)).toEqual([
                expect.objectContaining({
                    event: SALE_LOG_EVENTS.OFFER_NOT_SENT,
                    fields: expect.objectContaining({ depositId: DEPOSIT_ID, details: [SEND_FAILURE] }),
                }),
            ]);
        });
    });

    it("Should never put the asset in an offer to anyone but the buyer", async () => {
        givenSale(container);

        await sendSaleOffer(container);

        const offers = await sentOffers(container);
        expect(offers.every((offer) => offer.partner === BUYER_STEAM_ID)).toBe(true);
        expect(offers.flatMap((offer) => offer.itemsToGive.map((item) => item.assetid))).toEqual([ASSET_ID]);
    });
});
