import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { COMMAND_BUS, LOGGER } from "@/packages/external/di/packages.identifiers";
import { SALE_OFFER_WATCH } from "@/contexts/delivery/external/di/delivery.identifiers";
import { CheckSaleOfferCommand } from "@/contexts/delivery/application/check-sale-offer/check-sale-offer.command";
import { SaleOfferWatchSchedulerAdapter } from "@/contexts/delivery/infrastructure/tracking/sale-offer-watch.scheduler-adapter";
import { fakeClock, fakeScheduler } from "../../__builders__/tracking.builder";
import { OTHER_DEPOSIT_ID, REPLACING_OFFER_ID, watchedSaleOffer } from "../../application/__mocks__/sale-offer.mock";

const RATE_LIMITED = new Error("HTTP error 429 Too Many Requests");
const STEAM_DOWN = new Error("ECONNRESET");
const CONCURRENT_TICKS = 2;

const stubDispatch = () => jest.spyOn(container.get(COMMAND_BUS), "dispatch").mockResolvedValue();

let container: Container;

describe("SaleOfferWatchSchedulerAdapter", () => {
    beforeEach(() => {
        container = testContainer();
        jest.spyOn(container.get(LOGGER), "log").mockImplementation(() => {});
    });

    it("Should schedule nothing while no sale offer is watched", () => {
        container.get(SALE_OFFER_WATCH);

        expect(fakeScheduler(container).activeIntervals()).toEqual([]);
    });

    it("Should check the watched offers about every minute", () => {
        container.get(SALE_OFFER_WATCH).watch(watchedSaleOffer());

        expect(fakeScheduler(container).activeIntervals()).toEqual([SaleOfferWatchSchedulerAdapter.INTERVAL_MS]);
    });

    it("Should check each watched offer on a pass", async () => {
        const dispatchSpy = stubDispatch();
        container.get(SALE_OFFER_WATCH).watch(watchedSaleOffer());

        await fakeScheduler(container).tick();

        expect(dispatchSpy).toHaveBeenCalledWith(new CheckSaleOfferCommand(watchedSaleOffer()));
    });

    it("Should schedule a single pass for several watched offers", () => {
        const watch = container.get(SALE_OFFER_WATCH);
        watch.watch(watchedSaleOffer());

        watch.watch(watchedSaleOffer({ depositId: OTHER_DEPOSIT_ID }));

        expect(fakeScheduler(container).activeIntervals()).toHaveLength(1);
    });

    it("Should stop the passes once the last offer is unwatched", () => {
        const watch = container.get(SALE_OFFER_WATCH);
        watch.watch(watchedSaleOffer());

        watch.unwatch(watchedSaleOffer());

        expect(fakeScheduler(container).activeIntervals()).toEqual([]);
    });

    it("Should say a known offer was already watched", () => {
        const watch = container.get(SALE_OFFER_WATCH);
        watch.watch(watchedSaleOffer());

        expect(watch.watch(watchedSaleOffer())).toBe(false);
    });

    it("Should watch the offer that replaced a declined one for the same deposit", () => {
        const watch = container.get(SALE_OFFER_WATCH);
        watch.watch(watchedSaleOffer());

        watch.watch(watchedSaleOffer({ tradeOfferId: REPLACING_OFFER_ID }));

        expect(watch.find(watchedSaleOffer().depositId)?.tradeOfferId).toBe(REPLACING_OFFER_ID);
    });

    it("Should keep watching the replacing offer when the replaced one is unwatched late", () => {
        const watch = container.get(SALE_OFFER_WATCH);
        watch.watch(watchedSaleOffer({ tradeOfferId: REPLACING_OFFER_ID }));

        watch.unwatch(watchedSaleOffer());

        expect(watch.find(watchedSaleOffer().depositId)?.tradeOfferId).toBe(REPLACING_OFFER_ID);
    });

    it("Should keep checking the other offers when one check fails", async () => {
        const dispatchSpy = stubDispatch().mockRejectedValueOnce(STEAM_DOWN);
        const watch = container.get(SALE_OFFER_WATCH);
        watch.watch(watchedSaleOffer());
        watch.watch(watchedSaleOffer({ depositId: OTHER_DEPOSIT_ID }));

        await fakeScheduler(container).tick();

        expect(dispatchSpy).toHaveBeenCalledTimes(2);
    });

    it("Should not run two passes at once", async () => {
        const dispatchSpy = stubDispatch();
        container.get(SALE_OFFER_WATCH).watch(watchedSaleOffer());

        await fakeScheduler(container).tick(CONCURRENT_TICKS);

        expect(dispatchSpy).toHaveBeenCalledTimes(1);
    });

    it("Should back off after a rate limit", async () => {
        const dispatchSpy = stubDispatch().mockRejectedValueOnce(RATE_LIMITED);
        container.get(SALE_OFFER_WATCH).watch(watchedSaleOffer());
        await fakeScheduler(container).tick();

        await fakeScheduler(container).tick();

        expect(dispatchSpy).toHaveBeenCalledTimes(1);
    });

    it("Should check again once the back-off is over", async () => {
        const dispatchSpy = stubDispatch().mockRejectedValueOnce(RATE_LIMITED);
        container.get(SALE_OFFER_WATCH).watch(watchedSaleOffer());
        await fakeScheduler(container).tick();
        fakeClock(container).advance(SaleOfferWatchSchedulerAdapter.MAX_BACKOFF_MS);

        await fakeScheduler(container).tick();

        expect(dispatchSpy).toHaveBeenCalledTimes(2);
    });
});
