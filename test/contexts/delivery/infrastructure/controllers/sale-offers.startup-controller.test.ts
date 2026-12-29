import { alertsOf } from "@/__builders__/alerts.builder";
import { SALE_ALERT, SALE_LOG_EVENTS } from "@/contexts/delivery/application/sale.log-events";
import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { ASYNC_EVENT_BUS, COMMAND_BUS } from "@/packages/external/di/packages.identifiers";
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
import { rateLimited } from "@/contexts/trading/shared/external/csgoempire/market/__mocks__/csg-failures.mock";
import { ACCOUNT_ID } from "@/contexts/delivery/domain/__builders__/delivery.builder";
import { DEPOSIT_ID } from "@/contexts/delivery/domain/__builders__/sale.builder";
import { DEPOSIT_EXPIRES_AT_SECONDS, tradeDeposit } from "../../external/http/csgoempire/__mocks__/trade-deposit.mock";
import { publishedNames, sentOffers, steamSession } from "../../application/__builders__/delivery-scenario.builder";
import { givenSale } from "../../application/send-sale-offer/__builders__/selling-scenario.builder";
import { ourSaleOffer, depositIn } from "../../application/check-sale-offer/__builders__/followed-sale.builder";
import { OTHER_DEPOSIT_ID, SALE_OFFER_ID } from "../../application/__mocks__/sale-offer.mock";
import { fakeScheduler, moveClockTo } from "../../__builders__/tracking.builder";
import { SaleOfferWatchSchedulerAdapter } from "@/contexts/delivery/infrastructure/tracking/sale-offer-watch.scheduler-adapter";

const SENT: TradeStatus = 5;
const CANCELED: TradeStatus = 8;
const COMPLETED_BUT_REVERSIBLE: TradeStatus = 13;
const OLDER_OFFER_ID = "7555000100";
const LISTED_AT = Date.parse(`${tradeDeposit().created_at}Z`);
const OUTAGE = "HTTP error 503";
const OTHER_ASSET_ID = 40000000001;

const otherSoldDeposit = (): GetActiveTradesDeposit =>
    tradeDeposit({ status: SENT, id: OTHER_DEPOSIT_ID, item: { ...tradeDeposit().item, asset_id: OTHER_ASSET_ID } });

const otherAwaitingDeposit = (): GetActiveTradesDeposit =>
    tradeDeposit({ id: OTHER_DEPOSIT_ID, item: { ...tradeDeposit().item, asset_id: OTHER_ASSET_ID } });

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
    });

    it("Should raise an alert for an open sale offer while the marketplace lists no trade at all", async () => {
        await restartWith([], [ourSaleOffer()]);

        await resume();

        expect(alertsOf(container, SALE_ALERT)).toEqual([
            expect.objectContaining({
                event: SALE_LOG_EVENTS.UNKNOWN_OPEN_OFFER,
                fields: expect.objectContaining({ tradeOfferId: SALE_OFFER_ID }),
            }),
        ]);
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

    it("Should cancel an offer the buyer never accepted, even when the marketplace limits us right after", async () => {
        await restartWith([depositIn(COMPLETED_BUT_REVERSIBLE)], [ourSaleOffer()]);
        moveClockTo(container, DEPOSIT_EXPIRES_AT_SECONDS * 1000);
        const { data } = await container.get(CSG_DELIVERY_HTTP).getActiveTrades();
        jest.spyOn(container.get(CSG_DELIVERY_HTTP), "getActiveTrades")
            .mockRejectedValue(rateLimited())
            .mockResolvedValueOnce({ success: true, data });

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

    describe("When an earlier sale's offer of the same item was cancelled", () => {
        const cancelledAt = (createdAt: number | null): SteamTradeOffer =>
            ourSaleOffer({ state: STEAM_OFFER_STATE.CANCELED, createdAt });

        beforeEach(() => moveClockTo(container, DEPOSIT_EXPIRES_AT_SECONDS * 1000));

        it("Should not follow it as the current sale's", async () => {
            await restartWith([depositIn(SENT)], [cancelledAt(LISTED_AT - 1)]);

            await resume();

            expect(container.get(SALE_OFFER_WATCH).find(DEPOSIT_ID)).toBeUndefined();
            expect(alertsOf(container, SALE_ALERT)).toEqual([]);
        });

        it.each([
            ["was created after the listing", LISTED_AT + 1],
            ["has an unknown creation", null],
        ])("Should still raise the security alert for a cancelled offer that %s", async (_case, createdAt) => {
            await restartWith([depositIn(SENT)], [cancelledAt(createdAt)]);

            await resume();

            expect(alertsOf(container, SALE_ALERT).map(({ event }) => event)).toEqual([
                SALE_LOG_EVENTS.CANCELLED_BY_UNKNOWN,
            ]);
        });
    });

    describe("When the marketplace or Steam cannot be read at startup", () => {
        it("Should raise an alert", async () => {
            await restartWith([depositIn(SENT)], [ourSaleOffer()]);
            jest.spyOn(container.get(CSG_DELIVERY_HTTP), "getActiveTrades").mockRejectedValueOnce(new Error(OUTAGE));

            await resume();

            expect(alertsOf(container, SALE_ALERT)).toEqual([
                expect.objectContaining({
                    event: SALE_LOG_EVENTS.RESUME_FAILED,
                    error: expect.objectContaining({ message: OUTAGE }),
                }),
            ]);
        });

        it("Should retry on a schedule until the offers are followed again", async () => {
            await restartWith([depositIn(SENT)], [ourSaleOffer()]);
            jest.spyOn(container.get(CSG_DELIVERY_HTTP), "getActiveTrades").mockRejectedValueOnce(new Error(OUTAGE));
            await resume();

            await fakeScheduler(container).tick();

            expect(container.get(SALE_OFFER_WATCH).find(DEPOSIT_ID)?.tradeOfferId).toBe(SALE_OFFER_ID);
        });

        it("Should raise the alert only once while the retries keep failing", async () => {
            await restartWith([depositIn(SENT)], [ourSaleOffer()]);
            jest.spyOn(container.get(CSG_DELIVERY_HTTP), "getActiveTrades").mockRejectedValue(new Error(OUTAGE));
            await resume();

            await fakeScheduler(container).tick();

            expect(alertsOf(container, SALE_ALERT)).toHaveLength(1);
        });

        it("Should stop retrying once the rebuild succeeded", async () => {
            await restartWith([depositIn(SENT)], [ourSaleOffer()]);
            jest.spyOn(container.get(CSG_DELIVERY_HTTP), "getActiveTrades").mockRejectedValueOnce(new Error(OUTAGE));
            await resume();

            await fakeScheduler(container).tick();

            expect(fakeScheduler(container).activeIntervals()).toEqual([
                SaleOfferWatchSchedulerAdapter.INTERVAL_MS,
                SaleOfferWatchSchedulerAdapter.DEADLINE_INTERVAL_MS,
            ]);
        });
    });

    describe("When resuming one sale fails", () => {
        it("Should still resume the sales after it", async () => {
            await restartWith([otherAwaitingDeposit(), depositIn(SENT)], [ourSaleOffer()]);
            jest.spyOn(container.get(COMMAND_BUS), "dispatch").mockRejectedValueOnce(new Error(OUTAGE));

            await resume();

            expect(container.get(SALE_OFFER_WATCH).find(DEPOSIT_ID)?.tradeOfferId).toBe(SALE_OFFER_ID);
        });
    });

    it("Should rebuild only once when two resumes overlap", async () => {
        await restartWith([depositIn(SENT)], [ourSaleOffer()]);
        const listSpy = jest.spyOn(steamSession(container), "getSentOffersSince");

        await Promise.all([resume(), resume()]);

        expect(listSpy).toHaveBeenCalledTimes(1);
    });

    it("Should raise an alert for an open sale offer whose trade the marketplace no longer lists", async () => {
        await restartWith([otherSoldDeposit()], [ourSaleOffer()]);

        await resume();

        expect(alertsOf(container, SALE_ALERT).map(({ fields }) => fields.tradeOfferId)).toEqual([SALE_OFFER_ID]);
    });

    it("Should never cancel an open offer it cannot tie to a marketplace trade", async () => {
        await restartWith([otherSoldDeposit()], [ourSaleOffer()]);

        await resume();

        expect(await ourOfferState()).toBe(STEAM_OFFER_STATE.ACTIVE);
    });
});
