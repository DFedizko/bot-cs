import type { Container } from "inversify";
import { alertsOf } from "@/__builders__/alerts.builder";
import { testContainer } from "@/__builders__/test-container.builder";
import { ASYNC_EVENT_BUS } from "@/packages/external/di/packages.identifiers";
import { SALE_ALERT, SALE_LOG_EVENTS } from "@/contexts/delivery/application/sale.log-events";
import { SALE_OFFER_WATCH } from "@/contexts/delivery/external/di/delivery.identifiers";
import { STEAM_OFFER_STATE } from "@/contexts/delivery/infrastructure/steam/steam-trade-offer";
import type { TradeStatus } from "@/contexts/delivery/infrastructure/http/csgoempire/types/trade-status";
import { SaleTradePhase } from "@/contexts/delivery/domain/sale-offer-follow-up/sale-trade-phase";
import { DEPOSIT_ID } from "@/contexts/delivery/domain/__builders__/sale.builder";
import { SaleOfferAcceptedEvent } from "@/contexts/shared-kernel/events/sale-offer-accepted.event";
import { SaleOfferCancelledEvent } from "@/contexts/shared-kernel/events/sale-offer-cancelled.event";
import { SaleCancellationReason } from "@/contexts/shared-kernel/events/sale-cancellation-reason";
import { rateLimited } from "@/contexts/trading/shared/external/csgoempire/market/__mocks__/csg-failures.mock";
import { DEPOSIT_EXPIRES_AT_SECONDS, tradeDeposit } from "../../external/http/csgoempire/__mocks__/trade-deposit.mock";
import { moveClockTo } from "../../__builders__/tracking.builder";
import { publishedNames, sentOffers, steamSession } from "../__builders__/delivery-scenario.builder";
import { SALE_OFFER_ID, watchedSaleOffer } from "../__mocks__/sale-offer.mock";
import { checkSaleOffer, csgNow, depositIn, givenFollowedSale, isWatched } from "./__builders__/followed-sale.builder";

const { ACTIVE, ACCEPTED, CANCELED: OFFER_CANCELED } = STEAM_OFFER_STATE;
const SENT: TradeStatus = 5;
const CANCELED: TradeStatus = 8;
const COMPLETED_BUT_REVERSIBLE: TradeStatus = 13;
const DEADLINE_MS = DEPOSIT_EXPIRES_AT_SECONDS * 1000;
const STEAM_DOWN = new Error("ECONNRESET");
const COMPLETED = depositIn(COMPLETED_BUT_REVERSIBLE);

const limitCsg = () => jest.spyOn(csgNow(container), "getActiveTrades").mockRejectedValue(rateLimited());
const pushCompleted = () => container.get(SALE_OFFER_WATCH).reportPhase(DEPOSIT_ID, SaleTradePhase.COMPLETED);
const spyOnCancel = () => jest.spyOn(steamSession(container), "cancelOffer");
const spyOnPublish = () => jest.spyOn(container.get(ASYNC_EVENT_BUS), "publish");
const checkIgnoringFailure = () => checkSaleOffer(container).catch(() => undefined);
const offerState = async (): Promise<number | undefined> =>
    (await sentOffers(container)).find((offer) => offer.id === SALE_OFFER_ID)?.state;

let container: Container;

describe("CheckSaleOfferCommandHandler when the marketplace completed the sale", () => {
    beforeEach(() => {
        container = testContainer();
    });

    describe("Once the deadline passed and the offer is still open", () => {
        beforeEach(() => moveClockTo(container, DEADLINE_MS));

        it("Should cancel the offer and stop following it", async () => {
            givenFollowedSale(container, { deposits: [COMPLETED] });

            await checkSaleOffer(container);

            expect([await offerState(), isWatched(container)]).toEqual([OFFER_CANCELED, false]);
        });

        it("Should announce that the buyer did not accept", async () => {
            givenFollowedSale(container, { deposits: [COMPLETED] });
            const publishSpy = spyOnPublish();

            await checkSaleOffer(container);

            expect(publishSpy.mock.calls.flatMap(([events]) => events.map(({ payload }) => payload))).toEqual([
                { ...watchedSaleOffer(), reason: SaleCancellationReason.BUYER_DID_NOT_ACCEPT, reportedAt: null },
            ]);
        });

        it("Should raise one alert that tells the owner what to do, however often it is checked", async () => {
            givenFollowedSale(container, { deposits: [COMPLETED] });
            await checkSaleOffer(container);

            await checkSaleOffer(container);

            expect(alertsOf(container, SALE_ALERT)).toEqual([
                expect.objectContaining({
                    level: "error",
                    event: SALE_LOG_EVENTS.OFFER_CANCELLED,
                    fields: expect.objectContaining({
                        depositId: DEPOSIT_ID,
                        reason: SaleCancellationReason.BUYER_DID_NOT_ACCEPT,
                        nextStep:
                            "The buyer didn't accept in time, so the bot cancelled the Steam offer. " +
                            "Ask CSGOEmpire's support to cancel the sale before you list the item again.",
                    }),
                }),
            ]);
        });

        it("Should announce an accepted offer, and cancel and alert nothing", async () => {
            givenFollowedSale(container, { deposits: [COMPLETED], offerState: ACCEPTED });
            const [cancelSpy, publishSpy] = [spyOnCancel(), spyOnPublish()];

            await checkSaleOffer(container);

            expect([publishedNames(publishSpy), cancelSpy.mock.calls, alertsOf(container, SALE_ALERT)]).toEqual([
                [SaleOfferAcceptedEvent.EVENT_NAME],
                [],
                [],
            ]);
        });

        it("Should cancel on the next check, during a marketplace limit, when Steam fails the first cancel", async () => {
            givenFollowedSale(container, { deposits: [COMPLETED] });
            spyOnCancel().mockRejectedValueOnce(STEAM_DOWN);
            await checkIgnoringFailure();
            limitCsg();

            await checkSaleOffer(container);

            expect(await offerState()).toBe(OFFER_CANCELED);
        });

        it("Should announce the cancel and tell the owner when only Steam's answer to it was lost", async () => {
            givenFollowedSale(container, { deposits: [COMPLETED] });
            const session = steamSession(container);
            const cancel = session.cancelOffer.bind(session);
            const cancelSpy = spyOnCancel().mockImplementationOnce(async (offerId) => {
                await cancel(offerId);
                throw STEAM_DOWN;
            });
            const publishSpy = spyOnPublish();
            await checkIgnoringFailure();

            await checkSaleOffer(container);

            expect([cancelSpy.mock.calls.length, publishedNames(publishSpy), isWatched(container)]).toEqual([
                1,
                [SaleOfferCancelledEvent.EVENT_NAME],
                false,
            ]);
            expect(alertsOf(container, SALE_ALERT).map(({ event }) => event)).toEqual([
                SALE_LOG_EVENTS.CANCEL_FAILED,
                SALE_LOG_EVENTS.OFFER_CANCELLED,
            ]);
        });

        it.each([undefined, 0])("Should keep following while the marketplace gives %s as the deadline", async (at) => {
            const metadata = { expires_at: at };
            givenFollowedSale(container, { deposits: [tradeDeposit({ status: COMPLETED_BUT_REVERSIBLE, metadata })] });

            await checkSaleOffer(container);

            expect([await offerState(), isWatched(container)]).toEqual([ACTIVE, true]);
        });
    });

    describe("When the deadline was read before a marketplace limit", () => {
        beforeEach(async () => {
            givenFollowedSale(container, { deposits: [depositIn(SENT)] });
            await checkSaleOffer(container);
        });

        it("Should cancel after it, without asking the marketplace", async () => {
            const tradesSpy = limitCsg();
            moveClockTo(container, DEADLINE_MS);
            pushCompleted();

            await checkSaleOffer(container);

            expect([await offerState(), tradesSpy.mock.calls.length]).toEqual([OFFER_CANCELED, 0]);
        });

        it("Should not cancel before it", async () => {
            limitCsg();
            moveClockTo(container, DEADLINE_MS - 1);
            pushCompleted();

            await checkIgnoringFailure();

            expect([await offerState(), isWatched(container)]).toEqual([ACTIVE, true]);
        });
    });

    describe("While the deadline has not passed", () => {
        it("Should keep following the open offer", async () => {
            givenFollowedSale(container, { deposits: [COMPLETED] });

            await checkSaleOffer(container);

            expect([await offerState(), isWatched(container)]).toEqual([ACTIVE, true]);
        });

        it("Should cancel at once when the marketplace cancels the completed sale", async () => {
            givenFollowedSale(container, { deposits: [COMPLETED] });
            await checkSaleOffer(container);
            csgNow(container).replaceDeposits(depositIn(CANCELED));

            await checkSaleOffer(container);

            expect(await offerState()).toBe(OFFER_CANCELED);
        });
    });

    it("Should announce an accepted offer without asking the marketplace", async () => {
        givenFollowedSale(container, { offerState: ACCEPTED });
        const [tradesSpy, publishSpy] = [limitCsg(), spyOnPublish()];
        pushCompleted();

        await checkSaleOffer(container);

        expect([publishedNames(publishSpy), tradesSpy.mock.calls.length]).toEqual([
            [SaleOfferAcceptedEvent.EVENT_NAME],
            0,
        ]);
    });

    it("Should not cancel by the deadline alone while the marketplace keeps the sale open", async () => {
        moveClockTo(container, DEADLINE_MS);
        givenFollowedSale(container, { deposits: [depositIn(SENT)] });

        await checkSaleOffer(container);

        expect([await offerState(), isWatched(container)]).toEqual([ACTIVE, true]);
    });
});
