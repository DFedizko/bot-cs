import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { COMMAND_BUS } from "@/packages/external/di/packages.identifiers";
import { SALE_OFFER_WATCH } from "@/contexts/delivery/external/di/delivery.identifiers";
import { CheckSaleOfferCommand } from "@/contexts/delivery/application/check-sale-offer/check-sale-offer.command";
import { SaleTradePhase } from "@/contexts/delivery/domain/sale-offer-follow-up/sale-trade-phase";
import { DEPOSIT_ID } from "@/contexts/delivery/domain/__builders__/sale.builder";
import { rateLimited } from "@/contexts/trading/shared/external/csgoempire/market/__mocks__/csg-failures.mock";
import { SaleOfferWatchSchedulerAdapter } from "@/contexts/delivery/infrastructure/tracking/sale-offer-watch.scheduler-adapter";
import { fakeClock, fakeScheduler } from "../../__builders__/tracking.builder";
import { watchedSaleOffer } from "../../application/__mocks__/sale-offer.mock";

const { INTERVAL_MS, DEADLINE_INTERVAL_MS, DEADLINE_WINDOW_MS } = SaleOfferWatchSchedulerAdapter;
const TIME_LEFT_MS = 1_000;
const LONGER_MS = 5_000;

const stubDispatch = () => jest.spyOn(container.get(COMMAND_BUS), "dispatch").mockResolvedValue();
const watch = () => container.get(SALE_OFFER_WATCH);
const watchUntilDeadline = (): void => {
    watch().watch(watchedSaleOffer());
    watch().reportDeadline(DEPOSIT_ID, fakeClock(container).now() + TIME_LEFT_MS);
};
const checksOf = async (intervalMs: number): Promise<number> => {
    const dispatchSpy = stubDispatch();
    await fakeScheduler(container).tickEvery(intervalMs);
    return dispatchSpy.mock.calls.length;
};
const pauseByMarketplace = async (): Promise<void> => {
    stubDispatch().mockRejectedValueOnce(rateLimited());
    await fakeScheduler(container).tick();
    jest.restoreAllMocks();
};

let container: Container;

describe("SaleOfferWatchSchedulerAdapter around the deadline", () => {
    beforeEach(() => {
        container = testContainer();
    });

    describe("Knowing if the deadline passed", () => {
        it("Should not know it before anyone reports the deadline", () => {
            watch().watch(watchedSaleOffer());

            expect(watch().hasDeadlinePassed(DEPOSIT_ID)).toBeUndefined();
        });

        it.each([
            ["not passed just before it", TIME_LEFT_MS - 1, false],
            ["passed right at it", TIME_LEFT_MS, true],
        ])("Should say it has %s", (_case, elapsedMs, passed) => {
            watchUntilDeadline();

            fakeClock(container).advance(elapsedMs);

            expect(watch().hasDeadlinePassed(DEPOSIT_ID)).toBe(passed);
        });

        it("Should follow the latest deadline reported", () => {
            watchUntilDeadline();
            watch().reportDeadline(DEPOSIT_ID, fakeClock(container).now() + LONGER_MS);

            fakeClock(container).advance(TIME_LEFT_MS);

            expect(watch().hasDeadlinePassed(DEPOSIT_ID)).toBe(false);
        });

        it("Should forget the deadline of an offer it no longer watches", () => {
            watchUntilDeadline();

            watch().unwatch(watchedSaleOffer());

            expect(watch().hasDeadlinePassed(DEPOSIT_ID)).toBeUndefined();
        });

        it("Should keep no deadline for a deposit it does not watch", () => {
            watch().reportDeadline(DEPOSIT_ID, fakeClock(container).now());

            expect(watch().hasDeadlinePassed(DEPOSIT_ID)).toBeUndefined();
        });
    });

    describe("Checking every few seconds", () => {
        it.each([
            ["before the deadline", 0, 0],
            ["right at the deadline", TIME_LEFT_MS, 1],
            ["once the window after the deadline is over", TIME_LEFT_MS + DEADLINE_WINDOW_MS, 0],
        ])("Should check, %s (%i ms later), %i times", async (_case, elapsedMs, checks) => {
            watchUntilDeadline();
            fakeClock(container).advance(elapsedMs);

            expect(await checksOf(DEADLINE_INTERVAL_MS)).toBe(checks);
        });

        it("Should leave the offer out of the slower passes meanwhile", async () => {
            watchUntilDeadline();
            fakeClock(container).advance(TIME_LEFT_MS);

            expect(await checksOf(INTERVAL_MS)).toBe(0);
        });

        it("Should go back to the slower passes after it", async () => {
            watchUntilDeadline();
            fakeClock(container).advance(TIME_LEFT_MS + DEADLINE_WINDOW_MS);

            expect(await checksOf(INTERVAL_MS)).toBe(1);
        });
    });

    describe("When the marketplace completed the sale", () => {
        it.each([SaleTradePhase.CANCELLED, SaleTradePhase.TIMED_OUT])("Should still learn it is %s", (phase) => {
            watch().watch(watchedSaleOffer());
            watch().reportPhase(DEPOSIT_ID, SaleTradePhase.COMPLETED);

            watch().reportPhase(DEPOSIT_ID, phase);

            expect(watch().reportedPhaseOf(DEPOSIT_ID)?.phase).toBe(phase);
        });

        it.each([
            [SaleTradePhase.COMPLETED, SaleTradePhase.IN_PROGRESS],
            [SaleTradePhase.CANCELLED, SaleTradePhase.COMPLETED],
        ])("Should keep %s when a late %s arrives", (known, late) => {
            watch().watch(watchedSaleOffer());
            watch().reportPhase(DEPOSIT_ID, known);

            watch().reportPhase(DEPOSIT_ID, late);

            expect(watch().reportedPhaseOf(DEPOSIT_ID)?.phase).toBe(known);
        });

        it("Should check it during a pause of the marketplace once the deadline passed", async () => {
            watchUntilDeadline();
            await pauseByMarketplace();
            watch().reportPhase(DEPOSIT_ID, SaleTradePhase.COMPLETED);
            fakeClock(container).advance(TIME_LEFT_MS);
            const dispatchSpy = stubDispatch();

            await fakeScheduler(container).tick();

            expect(dispatchSpy.mock.calls).toEqual([[new CheckSaleOfferCommand(watchedSaleOffer())]]);
        });

        it("Should wait for the end of the pause while the deadline has not passed", async () => {
            watchUntilDeadline();
            await pauseByMarketplace();
            watch().reportPhase(DEPOSIT_ID, SaleTradePhase.COMPLETED);
            const dispatchSpy = stubDispatch();

            await fakeScheduler(container).tick();

            expect(dispatchSpy).not.toHaveBeenCalled();
        });
    });
});
