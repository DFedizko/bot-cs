import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { COMMAND_BUS } from "@/packages/external/di/packages.identifiers";
import { SALE_OFFER_WATCH } from "@/contexts/delivery/external/di/delivery.identifiers";
import { CheckSaleOfferCommand } from "@/contexts/delivery/application/check-sale-offer/check-sale-offer.command";
import { SaleTradePhase } from "@/contexts/delivery/domain/sale-offer-follow-up/sale-trade-phase";
import { rateLimited } from "@/contexts/trading/shared/external/csgoempire/market/__mocks__/csg-failures.mock";
import { SaleOfferWatchSchedulerAdapter } from "@/contexts/delivery/infrastructure/tracking/sale-offer-watch.scheduler-adapter";
import { fakeClock, fakeScheduler } from "../../__builders__/tracking.builder";
import { OTHER_DEPOSIT_ID, REPLACING_OFFER_ID, watchedSaleOffer } from "../../application/__mocks__/sale-offer.mock";

const RATE_LIMITED = new Error("HTTP error 429 Too Many Requests");
const STEAM_DOWN = new Error("ECONNRESET");
const CONCURRENT_TICKS = 2;

const FIRST_BACKOFF_MS = 2 * SaleOfferWatchSchedulerAdapter.INTERVAL_MS;
const OPEN_SALE = watchedSaleOffer({ depositId: OTHER_DEPOSIT_ID });
const ENDED_CHECK = new CheckSaleOfferCommand(watchedSaleOffer());
const OPEN_CHECK = new CheckSaleOfferCommand(OPEN_SALE);

const stubDispatch = () => jest.spyOn(container.get(COMMAND_BUS), "dispatch").mockResolvedValue();

const endSale = (): void =>
    container.get(SALE_OFFER_WATCH).reportPhase(watchedSaleOffer().depositId, SaleTradePhase.TIMED_OUT);

const givenPausedBy = async (limit: Error) => {
    const dispatchSpy = stubDispatch().mockRejectedValueOnce(limit);
    const watch = container.get(SALE_OFFER_WATCH);
    watch.watch(OPEN_SALE);
    watch.watch(watchedSaleOffer());
    await fakeScheduler(container).tick();
    dispatchSpy.mockClear();
    endSale();
    return dispatchSpy;
};

let container: Container;

describe("SaleOfferWatchSchedulerAdapter", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should schedule nothing while no sale offer is watched", () => {
        container.get(SALE_OFFER_WATCH);

        expect(fakeScheduler(container).activeIntervals()).toEqual([]);
    });

    it("Should check the watched offers about every minute", () => {
        container.get(SALE_OFFER_WATCH).watch(watchedSaleOffer());

        expect(fakeScheduler(container).activeIntervals()).toContain(SaleOfferWatchSchedulerAdapter.INTERVAL_MS);
    });

    it("Should check each watched offer on a pass", async () => {
        const dispatchSpy = stubDispatch();
        container.get(SALE_OFFER_WATCH).watch(watchedSaleOffer());

        await fakeScheduler(container).tick();

        expect(dispatchSpy).toHaveBeenCalledWith(new CheckSaleOfferCommand(watchedSaleOffer()));
    });

    it("Should schedule nothing more for a second watched offer", () => {
        const watch = container.get(SALE_OFFER_WATCH);
        watch.watch(watchedSaleOffer());
        const scheduled = fakeScheduler(container).activeIntervals();

        watch.watch(watchedSaleOffer({ depositId: OTHER_DEPOSIT_ID }));

        expect(fakeScheduler(container).activeIntervals()).toEqual(scheduled);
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

    describe("When a sale ended while the checks are paused", () => {
        it("Should check only the ended sale when the marketplace caused the pause", async () => {
            const dispatchSpy = await givenPausedBy(rateLimited());

            await fakeScheduler(container).tick();

            expect(dispatchSpy.mock.calls).toEqual([[ENDED_CHECK]]);
        });

        it("Should try the ended sale again on the next pass when Steam failed", async () => {
            const dispatchSpy = await givenPausedBy(rateLimited());
            dispatchSpy.mockRejectedValueOnce(STEAM_DOWN);
            await fakeScheduler(container).tick();

            await fakeScheduler(container).tick();

            expect(dispatchSpy.mock.calls).toEqual([[ENDED_CHECK], [ENDED_CHECK]]);
        });

        it("Should check nothing when Steam caused the pause", async () => {
            const dispatchSpy = await givenPausedBy(RATE_LIMITED);

            await fakeScheduler(container).tick();

            expect(dispatchSpy).not.toHaveBeenCalled();
        });

        it("Should check nothing once Steam limits the ended sale too", async () => {
            const dispatchSpy = await givenPausedBy(rateLimited());
            dispatchSpy.mockRejectedValueOnce(RATE_LIMITED);
            await fakeScheduler(container).tick();
            dispatchSpy.mockClear();

            await fakeScheduler(container).tick();

            expect(dispatchSpy).not.toHaveBeenCalled();
        });

        it("Should keep growing the back-off of the open sales", async () => {
            const dispatchSpy = await givenPausedBy(rateLimited());
            await fakeScheduler(container).tick();
            fakeClock(container).advance(FIRST_BACKOFF_MS);
            dispatchSpy.mockRejectedValueOnce(rateLimited());
            await fakeScheduler(container).tick();
            fakeClock(container).advance(FIRST_BACKOFF_MS);
            dispatchSpy.mockClear();

            await fakeScheduler(container).tick();

            expect(dispatchSpy).not.toHaveBeenCalledWith(OPEN_CHECK);
        });
    });
});
