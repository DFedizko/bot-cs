import { alertsOf } from "@/__builders__/alerts.builder";
import { SALE_ALERT, SALE_LOG_EVENTS } from "@/contexts/delivery/application/sale.log-events";
import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { ASYNC_EVENT_BUS } from "@/packages/external/di/packages.identifiers";
import { rateLimited } from "@/contexts/trading/shared/external/csgoempire/market/__mocks__/csg-failures.mock";
import { SaleOfferAcceptedEvent } from "@/contexts/shared-kernel/events/sale-offer-accepted.event";
import { SALE_OFFER_WATCH } from "@/contexts/delivery/external/di/delivery.identifiers";
import { STEAM_OFFER_STATE } from "@/contexts/delivery/infrastructure/steam/steam-trade-offer";
import type { TradeStatus } from "@/contexts/delivery/infrastructure/http/csgoempire/types/trade-status";
import { SaleTradePhase } from "@/contexts/delivery/domain/sale-offer-follow-up/sale-trade-phase";
import { SaleCancellationReason } from "@/contexts/shared-kernel/events/sale-cancellation-reason";
import { CheckSaleOfferCommandHandler } from "@/contexts/delivery/application/check-sale-offer/check-sale-offer.command-handler";
import { fakeClock } from "../../__builders__/tracking.builder";
import { DEPOSIT_ID } from "@/contexts/delivery/domain/__builders__/sale.builder";
import { sentOffers, steamSession } from "../__builders__/delivery-scenario.builder";
import { SALE_OFFER_ID, watchedSaleOffer } from "../__mocks__/sale-offer.mock";
import { checkSaleOffer, csgNow, depositIn, givenFollowedSale, isWatched } from "./__builders__/followed-sale.builder";

const SENT: TradeStatus = 5;
const MISS_GAP_MS = CheckSaleOfferCommandHandler.MIN_MISS_GAP_MS;
const PUSH_TO_MISS_MS = 1000;
const CANCELLED_LIVE = [SaleTradePhase.TIMED_OUT, SaleTradePhase.CANCELLED];

const givenCsgLimit = () =>
    jest.spyOn(csgNow(container), "getActiveTrades").mockImplementation(() => Promise.reject(rateLimited()));

const missOnceAndWait = async (): Promise<void> => {
    await checkSaleOffer(container);
    fakeClock(container).advance(MISS_GAP_MS);
};

const offerState = async (): Promise<number | undefined> =>
    (await sentOffers(container)).find((offer) => offer.id === SALE_OFFER_ID)?.state;

let container: Container;

describe("CheckSaleOfferCommandHandler when the trade ends", () => {
    beforeEach(() => {
        container = testContainer();
    });

    describe("When the marketplace no longer lists the trade of an open offer", () => {
        it("Should wait for one more check, in case the list missed it", async () => {
            givenFollowedSale(container, { deposits: [] });

            await checkSaleOffer(container);

            expect([isWatched(container), await offerState()]).toEqual([true, STEAM_OFFER_STATE.ACTIVE]);
        });

        it("Should cancel the offer once two checks far enough apart miss the trade", async () => {
            givenFollowedSale(container, { deposits: [] });
            await missOnceAndWait();

            await checkSaleOffer(container);

            expect([isWatched(container), await offerState()]).toEqual([false, STEAM_OFFER_STATE.CANCELED]);
        });

        it("Should not cancel when the second miss comes too soon after the first", async () => {
            givenFollowedSale(container, { deposits: [] });
            await checkSaleOffer(container);
            fakeClock(container).advance(MISS_GAP_MS - 1);

            await checkSaleOffer(container);

            expect([isWatched(container), await offerState()]).toEqual([true, STEAM_OFFER_STATE.ACTIVE]);
        });

        it("Should not cancel while a live update after the first miss shows the trade as active", async () => {
            givenFollowedSale(container, { deposits: [] });
            await missOnceAndWait();
            container.get(SALE_OFFER_WATCH).reportPhase(DEPOSIT_ID, SaleTradePhase.IN_PROGRESS);

            await checkSaleOffer(container);

            expect([isWatched(container), await offerState()]).toEqual([true, STEAM_OFFER_STATE.ACTIVE]);
        });

        it("Should cancel when the live update showing the trade active came before the first miss", async () => {
            givenFollowedSale(container, { deposits: [] });
            container.get(SALE_OFFER_WATCH).reportPhase(DEPOSIT_ID, SaleTradePhase.IN_PROGRESS);
            fakeClock(container).advance(PUSH_TO_MISS_MS);
            await missOnceAndWait();

            await checkSaleOffer(container);

            expect(await offerState()).toBe(STEAM_OFFER_STATE.CANCELED);
        });

        it("Should cancel one gap after the last live update when the trade stays missing", async () => {
            givenFollowedSale(container, { deposits: [] });
            await missOnceAndWait();
            container.get(SALE_OFFER_WATCH).reportPhase(DEPOSIT_ID, SaleTradePhase.IN_PROGRESS);
            await checkSaleOffer(container);
            fakeClock(container).advance(MISS_GAP_MS);

            await checkSaleOffer(container);

            expect(await offerState()).toBe(STEAM_OFFER_STATE.CANCELED);
        });

        it("Should restart the gap when the trade shows up again between two misses", async () => {
            givenFollowedSale(container, { deposits: [] });
            await missOnceAndWait();
            csgNow(container).replaceDeposits(depositIn(SENT));
            await checkSaleOffer(container);
            csgNow(container).replaceDeposits();
            await checkSaleOffer(container);

            await checkSaleOffer(container);

            expect(await offerState()).toBe(STEAM_OFFER_STATE.ACTIVE);
        });

        it("Should start counting again once the trade is listed", async () => {
            givenFollowedSale(container, { deposits: [] });
            await checkSaleOffer(container);
            csgNow(container).replaceDeposits(depositIn(SENT));
            await checkSaleOffer(container);
            csgNow(container).replaceDeposits();
            fakeClock(container).advance(MISS_GAP_MS);

            await checkSaleOffer(container);

            expect(await offerState()).toBe(STEAM_OFFER_STATE.ACTIVE);
        });

        it("Should raise an alert and announce the cancel", async () => {
            givenFollowedSale(container, { deposits: [] });
            const publishSpy = jest.spyOn(container.get(ASYNC_EVENT_BUS), "publish");
            await missOnceAndWait();

            await checkSaleOffer(container);

            expect([
                alertsOf(container, SALE_ALERT)[0]?.fields.reason,
                publishSpy.mock.calls[0]?.[0]?.[0]?.payload,
            ]).toEqual([
                SaleCancellationReason.TRADE_NO_LONGER_LISTED,
                { ...watchedSaleOffer(), reason: SaleCancellationReason.TRADE_NO_LONGER_LISTED, reportedAt: null },
            ]);
        });
    });

    describe("When the marketplace pushed that it ended the trade", () => {
        it("Should stop following, without cancelling, on a pushed completion", async () => {
            givenFollowedSale(container);
            container.get(SALE_OFFER_WATCH).reportPhase(DEPOSIT_ID, SaleTradePhase.COMPLETED);

            await checkSaleOffer(container);

            expect([isWatched(container), await offerState()]).toEqual([false, STEAM_OFFER_STATE.ACTIVE]);
        });

        it("Should cancel at once even while the trade list still shows it waiting", async () => {
            givenFollowedSale(container);
            container.get(SALE_OFFER_WATCH).reportPhase(DEPOSIT_ID, SaleTradePhase.TIMED_OUT);

            await checkSaleOffer(container);

            expect(await offerState()).toBe(STEAM_OFFER_STATE.CANCELED);
        });

        it("Should cancel at once even when the list no longer shows the trade", async () => {
            givenFollowedSale(container, { deposits: [] });
            container.get(SALE_OFFER_WATCH).reportPhase(DEPOSIT_ID, SaleTradePhase.CANCELLED);

            await checkSaleOffer(container);

            expect(await offerState()).toBe(STEAM_OFFER_STATE.CANCELED);
        });

        it("Should still cancel on the next plain check when the first cancel failed", async () => {
            givenFollowedSale(container);
            container.get(SALE_OFFER_WATCH).reportPhase(DEPOSIT_ID, SaleTradePhase.CANCELLED);
            jest.spyOn(steamSession(container), "cancelOffer").mockRejectedValueOnce(new Error("ECONNRESET"));
            await checkSaleOffer(container).catch(() => undefined);

            await checkSaleOffer(container);

            expect(await offerState()).toBe(STEAM_OFFER_STATE.CANCELED);
        });

        it.each(CANCELLED_LIVE)("Should cancel at once, without asking the marketplace, when %s", async (phase) => {
            givenFollowedSale(container);
            const tradesSpy = givenCsgLimit();
            container.get(SALE_OFFER_WATCH).reportPhase(DEPOSIT_ID, phase);

            await checkSaleOffer(container);

            expect([await offerState(), tradesSpy.mock.calls.length]).toEqual([STEAM_OFFER_STATE.CANCELED, 0]);
        });

        it("Should cancel at once when the end arrives during a check the marketplace refuses", async () => {
            givenFollowedSale(container);
            givenCsgLimit().mockImplementationOnce(() => {
                container.get(SALE_OFFER_WATCH).reportPhase(DEPOSIT_ID, SaleTradePhase.TIMED_OUT);
                void checkSaleOffer(container);
                return Promise.reject(rateLimited());
            });

            await checkSaleOffer(container).catch(() => undefined);

            expect(await offerState()).toBe(STEAM_OFFER_STATE.CANCELED);
        });

        it("Should stop following a completed sale without asking the marketplace", async () => {
            givenFollowedSale(container);
            const tradesSpy = givenCsgLimit();
            container.get(SALE_OFFER_WATCH).reportPhase(DEPOSIT_ID, SaleTradePhase.COMPLETED);

            await checkSaleOffer(container);

            expect([isWatched(container), tradesSpy.mock.calls.length]).toEqual([false, 0]);
        });

        it("Should announce as accepted, with an alert, an offer the buyer already accepted", async () => {
            givenFollowedSale(container, { offerState: STEAM_OFFER_STATE.ACCEPTED });
            givenCsgLimit();
            const cancelSpy = jest.spyOn(steamSession(container), "cancelOffer");
            const publishSpy = jest.spyOn(container.get(ASYNC_EVENT_BUS), "publish");
            container.get(SALE_OFFER_WATCH).reportPhase(DEPOSIT_ID, SaleTradePhase.TIMED_OUT);

            await checkSaleOffer(container);

            expect([
                cancelSpy.mock.calls.length,
                publishSpy.mock.calls.flatMap(([events]) => events.map(({ name }) => name)),
                alertsOf(container, SALE_ALERT).map(({ event }) => event),
            ]).toEqual([0, [SaleOfferAcceptedEvent.EVENT_NAME], [SALE_LOG_EVENTS.ACCEPTED_AFTER_TRADE_ENDED]]);
        });

        it("Should still ask the marketplace when the live update shows the trade as active", async () => {
            givenFollowedSale(container);
            const tradesSpy = givenCsgLimit();
            container.get(SALE_OFFER_WATCH).reportPhase(DEPOSIT_ID, SaleTradePhase.IN_PROGRESS);

            await checkSaleOffer(container).catch(() => undefined);

            expect([await offerState(), tradesSpy.mock.calls.length]).toEqual([STEAM_OFFER_STATE.ACTIVE, 1]);
        });
    });

    it("Should check again a deposit whose check arrived while another one ran", async () => {
        givenFollowedSale(container, { deposits: [depositIn(SENT)] });
        const session = steamSession(container);
        const readOffer = session.getOffer.bind(session);
        const getOfferSpy = jest.spyOn(session, "getOffer").mockImplementationOnce((offerId) => {
            void checkSaleOffer(container);
            return readOffer(offerId);
        });

        await checkSaleOffer(container);

        expect(getOfferSpy).toHaveBeenCalledTimes(2);
    });
});
