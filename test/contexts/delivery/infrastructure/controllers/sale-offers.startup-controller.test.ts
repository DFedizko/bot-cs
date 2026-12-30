import { alertsOf } from "@/__builders__/alerts.builder";
import { SALE_ALERT, SALE_LOG_EVENTS } from "@/contexts/delivery/application/sale.log-events";
import { ResumeSalesCommand } from "@/contexts/delivery/application/resume-sales/resume-sales.command";
import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { COMMAND_BUS } from "@/packages/external/di/packages.identifiers";
import {
    CSG_DELIVERY_HTTP,
    SALE_OFFER_WATCH,
    SALE_OFFERS_STARTUP_CONTROLLER,
} from "@/contexts/delivery/external/di/delivery.identifiers";
import type { TradeStatus } from "@/contexts/delivery/infrastructure/http/csgoempire/types/trade-status";
import type { SteamTradeOffer } from "@/contexts/delivery/infrastructure/steam/steam-trade-offer";
import type { GetActiveTradesDeposit } from "@/contexts/delivery/infrastructure/http/csgoempire/get-active-trades";
import { ACCOUNT_ID } from "@/contexts/delivery/domain/__builders__/delivery.builder";
import { DEPOSIT_ID } from "@/contexts/delivery/domain/__builders__/sale.builder";
import { steamSession } from "../../application/__builders__/delivery-scenario.builder";
import { givenSale } from "../../application/send-sale-offer/__builders__/selling-scenario.builder";
import { ourSaleOffer, depositIn } from "../../application/check-sale-offer/__builders__/followed-sale.builder";
import { SALE_OFFER_ID } from "../../application/__mocks__/sale-offer.mock";
import { fakeScheduler } from "../../__builders__/tracking.builder";
import { SaleOfferWatchSchedulerAdapter } from "@/contexts/delivery/infrastructure/tracking/sale-offer-watch.scheduler-adapter";

const SENT: TradeStatus = 5;
const OUTAGE = "HTTP error 503";

const restartWith = async (deposits: GetActiveTradesDeposit[], offers: SteamTradeOffer[]): Promise<void> => {
    givenSale(container, { deposits, offers });
    await container.getAsync(COMMAND_BUS);
};

const resume = async (): Promise<void> => (await container.getAsync(SALE_OFFERS_STARTUP_CONTROLLER)).resume(ACCOUNT_ID);

let container: Container;

describe("SaleOffersStartupController", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should resume the account's sales", async () => {
        const dispatchSpy = jest.spyOn(await container.getAsync(COMMAND_BUS), "dispatch").mockResolvedValue();

        await resume();

        expect(dispatchSpy.mock.calls).toEqual([[new ResumeSalesCommand(ACCOUNT_ID)]]);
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

    it("Should rebuild only once when two resumes overlap", async () => {
        await restartWith([depositIn(SENT)], [ourSaleOffer()]);
        const listSpy = jest.spyOn(steamSession(container), "getSentOffersSince");

        await Promise.all([resume(), resume()]);

        expect(listSpy).toHaveBeenCalledTimes(1);
    });
});
