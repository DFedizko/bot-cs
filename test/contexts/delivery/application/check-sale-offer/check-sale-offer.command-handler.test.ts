import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { ASYNC_EVENT_BUS, LOGGER } from "@/packages/external/di/packages.identifiers";
import { STEAM_OFFER_STATE } from "@/contexts/delivery/infrastructure/steam/steam-trade-offer";
import type { TradeStatus } from "@/contexts/delivery/infrastructure/http/csgoempire/types/trade-status";
import { SaleOfferAcceptedEvent } from "@/contexts/shared-kernel/events/sale-offer-accepted.event";
import { SaleOfferCancelledEvent } from "@/contexts/shared-kernel/events/sale-offer-cancelled.event";
import { SaleCancellationReason } from "@/contexts/shared-kernel/events/sale-cancellation-reason";
import { sentOffers, steamSession } from "../__builders__/delivery-scenario.builder";
import { REPLACING_OFFER_ID, SALE_OFFER_ID, watchedSaleOffer } from "../__mocks__/sale-offer.mock";
import { checkSaleOffer, depositIn, givenFollowedSale, isWatched } from "./__builders__/followed-sale.builder";

const SENT: TradeStatus = 5;
const CANCELED: TradeStatus = 8;
const TIMED_OUT: TradeStatus = 9;
const COMPLETED_BUT_REVERSIBLE: TradeStatus = 13;
const CANCELLATIONS: [string, TradeStatus, SaleCancellationReason][] = [
    ["cancelled", CANCELED, SaleCancellationReason.TRADE_CANCELLED_ON_CSG],
    ["timed out", TIMED_OUT, SaleCancellationReason.TRADE_TIMED_OUT_ON_CSG],
    ["timed out but reversible", 15, SaleCancellationReason.TRADE_TIMED_OUT_ON_CSG],
];

const offerState = async (): Promise<number | undefined> =>
    (await sentOffers(container)).find((offer) => offer.id === SALE_OFFER_ID)?.state;

let container: Container;

describe("CheckSaleOfferCommandHandler", () => {
    beforeEach(() => {
        container = testContainer();
        jest.spyOn(container.get(LOGGER), "log").mockImplementation(() => {});
        jest.spyOn(container.get(LOGGER), "error").mockImplementation(() => {});
    });

    describe("When the buyer accepted the offer", () => {
        it("Should announce the accepted sale offer", async () => {
            givenFollowedSale(container, { offerState: STEAM_OFFER_STATE.ACCEPTED, deposits: [depositIn(SENT)] });
            const publishSpy = jest.spyOn(container.get(ASYNC_EVENT_BUS), "publish");

            await checkSaleOffer(container);

            expect(publishSpy).toHaveBeenCalledWith([
                expect.objectContaining({ name: SaleOfferAcceptedEvent.EVENT_NAME, payload: watchedSaleOffer() }),
            ]);
        });

        it("Should stop following the offer", async () => {
            givenFollowedSale(container, { offerState: STEAM_OFFER_STATE.ACCEPTED });

            await checkSaleOffer(container);

            expect(isWatched(container)).toBe(false);
        });

        it("Should raise an alert when the buyer accepted after the marketplace ended the trade", async () => {
            givenFollowedSale(container, { offerState: STEAM_OFFER_STATE.ACCEPTED, deposits: [depositIn(TIMED_OUT)] });
            const alertSpy = jest.spyOn(container.get(LOGGER), "error");

            await checkSaleOffer(container);

            expect(alertSpy).toHaveBeenCalledTimes(1);
        });

        it("Should announce the acceptance only once when two checks overlap", async () => {
            givenFollowedSale(container, { offerState: STEAM_OFFER_STATE.ACCEPTED });
            const publishSpy = jest.spyOn(container.get(ASYNC_EVENT_BUS), "publish");

            await Promise.all([checkSaleOffer(container), checkSaleOffer(container)]);

            expect(publishSpy).toHaveBeenCalledTimes(1);
        });

        it("Should announce the acceptance only once when checked twice", async () => {
            givenFollowedSale(container, { offerState: STEAM_OFFER_STATE.ACCEPTED });
            const publishSpy = jest.spyOn(container.get(ASYNC_EVENT_BUS), "publish");
            await checkSaleOffer(container);

            await checkSaleOffer(container);

            expect(publishSpy).toHaveBeenCalledTimes(1);
        });
    });

    describe.each(CANCELLATIONS)("When the marketplace %s the trade", (_case, status, reason) => {
        it("Should cancel our open Steam offer at once", async () => {
            givenFollowedSale(container, { deposits: [depositIn(status)] });

            await checkSaleOffer(container);

            expect(await offerState()).toBe(STEAM_OFFER_STATE.CANCELED);
        });

        it("Should announce the cancelled sale offer with the reason", async () => {
            givenFollowedSale(container, { deposits: [depositIn(status)] });
            const publishSpy = jest.spyOn(container.get(ASYNC_EVENT_BUS), "publish");

            await checkSaleOffer(container);

            expect(publishSpy).toHaveBeenCalledWith([
                expect.objectContaining({
                    name: SaleOfferCancelledEvent.EVENT_NAME,
                    payload: { ...watchedSaleOffer(), reason },
                }),
            ]);
        });

        it("Should stop following the offer", async () => {
            givenFollowedSale(container, { deposits: [depositIn(status)] });

            await checkSaleOffer(container);

            expect(isWatched(container)).toBe(false);
        });

        it("Should cancel an offer still waiting for our confirmation", async () => {
            givenFollowedSale(container, {
                deposits: [depositIn(status)],
                offerState: STEAM_OFFER_STATE.CREATED_NEEDS_CONFIRMATION,
            });

            await checkSaleOffer(container);

            expect(await offerState()).toBe(STEAM_OFFER_STATE.CANCELED);
        });

        it("Should cancel nothing when the buyer had already declined", async () => {
            givenFollowedSale(container, { deposits: [depositIn(status)], offerState: STEAM_OFFER_STATE.DECLINED });
            const cancelSpy = jest.spyOn(steamSession(container), "cancelOffer");

            await checkSaleOffer(container);

            expect(cancelSpy).not.toHaveBeenCalled();
        });
    });

    it("Should keep following the offer when cancelling it fails, to retry on the next pass", async () => {
        givenFollowedSale(container, { deposits: [depositIn(CANCELED)] });
        jest.spyOn(steamSession(container), "cancelOffer").mockRejectedValue(new Error("ECONNRESET"));

        await checkSaleOffer(container).catch(() => undefined);

        expect(isWatched(container)).toBe(true);
    });

    it("Should raise one alert when cancelling the offer of a cancelled trade keeps failing", async () => {
        givenFollowedSale(container, { deposits: [depositIn(CANCELED)] });
        jest.spyOn(steamSession(container), "cancelOffer").mockRejectedValue(new Error("ECONNRESET"));
        const alertSpy = jest.spyOn(container.get(LOGGER), "error");
        await checkSaleOffer(container).catch(() => undefined);

        await checkSaleOffer(container).catch(() => undefined);

        expect(alertSpy.mock.calls).toEqual([[expect.stringContaining("Could not cancel")]]);
    });

    it("Should stop following an open offer once the marketplace completed the trade", async () => {
        givenFollowedSale(container, { deposits: [depositIn(COMPLETED_BUT_REVERSIBLE)] });

        await checkSaleOffer(container);

        expect(isWatched(container)).toBe(false);
    });

    it("Should leave an open offer alone while the buyer may still accept it", async () => {
        givenFollowedSale(container, { deposits: [depositIn(SENT)] });
        const publishSpy = jest.spyOn(container.get(ASYNC_EVENT_BUS), "publish");

        await checkSaleOffer(container);

        expect([isWatched(container), publishSpy.mock.calls.length, await offerState()]).toEqual([
            true,
            0,
            STEAM_OFFER_STATE.ACTIVE,
        ]);
    });

    describe("When the marketplace no longer lists the trade of an open offer", () => {
        it("Should cancel the offer, so the buyer cannot take the item without paying", async () => {
            givenFollowedSale(container, { deposits: [] });

            await checkSaleOffer(container);

            expect([isWatched(container), await offerState()]).toEqual([false, STEAM_OFFER_STATE.CANCELED]);
        });

        it("Should raise an alert", async () => {
            givenFollowedSale(container, { deposits: [] });
            const alertSpy = jest.spyOn(container.get(LOGGER), "error");

            await checkSaleOffer(container);

            expect(alertSpy).toHaveBeenCalledWith(expect.stringContaining("no longer lists"));
        });

        it("Should announce the cancelled sale offer", async () => {
            givenFollowedSale(container, { deposits: [] });
            const publishSpy = jest.spyOn(container.get(ASYNC_EVENT_BUS), "publish");

            await checkSaleOffer(container);

            expect(publishSpy).toHaveBeenCalledWith([
                expect.objectContaining({
                    payload: { ...watchedSaleOffer(), reason: SaleCancellationReason.TRADE_NO_LONGER_LISTED },
                }),
            ]);
        });
    });

    it("Should do nothing for an offer it no longer follows", async () => {
        givenFollowedSale(container, { deposits: [depositIn(CANCELED)] });
        const cancelSpy = jest.spyOn(steamSession(container), "cancelOffer");

        await checkSaleOffer(container, watchedSaleOffer({ tradeOfferId: REPLACING_OFFER_ID }));

        expect(cancelSpy).not.toHaveBeenCalled();
    });

    describe.each([
        ["cancelled", STEAM_OFFER_STATE.CANCELED],
        ["countered", STEAM_OFFER_STATE.COUNTERED],
        ["cancelled by a second factor", STEAM_OFFER_STATE.CANCELED_BY_SECOND_FACTOR],
    ])("When someone we don't know %s the offer while the trade is open", (_case, state) => {
        it("Should raise a security alert", async () => {
            givenFollowedSale(container, { offerState: state });
            const alertSpy = jest.spyOn(container.get(LOGGER), "error");

            await checkSaleOffer(container);

            expect(alertSpy).toHaveBeenCalledWith(expect.stringContaining("possible API-key scam"));
        });

        it("Should announce the offer as cancelled by an unknown party and stop following it", async () => {
            givenFollowedSale(container, { offerState: state });
            const publishSpy = jest.spyOn(container.get(ASYNC_EVENT_BUS), "publish");

            await checkSaleOffer(container);

            expect([publishSpy.mock.calls[0]?.[0]?.[0]?.payload, isWatched(container)]).toEqual([
                { ...watchedSaleOffer(), reason: SaleCancellationReason.CANCELLED_BY_UNKNOWN_PARTY },
                false,
            ]);
        });

        it("Should never send the item again", async () => {
            givenFollowedSale(container, { offerState: state });
            const sendSpy = jest.spyOn(steamSession(container), "sendOffer");

            await checkSaleOffer(container);

            expect(sendSpy).not.toHaveBeenCalled();
        });
    });
});
