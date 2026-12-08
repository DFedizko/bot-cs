import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { ASYNC_EVENT_BUS, COMMAND_BUS, LOGGER } from "@/packages/external/di/packages.identifiers";
import { SALE_OFFER_WATCH } from "@/contexts/delivery/external/di/delivery.identifiers";
import { STEAM_OFFER_STATE } from "@/contexts/delivery/infrastructure/steam/steam-trade-offer";
import type { TradeStatus } from "@/contexts/delivery/infrastructure/http/csgoempire/types/trade-status";
import { SaleResender } from "@/contexts/delivery/application/check-sale-offer/sale-resender";
import { SaleOfferSentEvent } from "@/contexts/shared-kernel/events/sale-offer-sent.event";
import { Sale } from "@/contexts/delivery/domain/sale-offer/sale";
import {
    BUYER_STEAM_ID,
    DEPOSIT_ID,
    STRANGER_STEAM_ID,
    STRANGER_TRADE_URL,
} from "@/contexts/delivery/domain/__builders__/sale.builder";
import {
    buyerPartner,
    DEPOSIT_EXPIRES_AT_SECONDS,
    tradeDeposit,
} from "../../external/http/csgoempire/__mocks__/trade-deposit.mock";
import { fakeClock } from "../../__builders__/tracking.builder";
import { sentOffers, steamSession } from "../__builders__/delivery-scenario.builder";
import { REPLACING_OFFER_ID, watchedSaleOffer } from "../__mocks__/sale-offer.mock";
import {
    checkSaleOffer,
    csgNow,
    depositIn,
    givenFollowedSale,
    isWatched,
    ourSaleOffer,
} from "./__builders__/followed-sale.builder";

const SENT: TradeStatus = 5;
const CANCELED: TradeStatus = 8;
const MS_IN_SECOND = 1000;
const [FIRST_DELAY_MS] = SaleResender.ATTEMPT_DELAYS_MS;
const EARLIER_DECLINED_IDS = ["7555000901", "7555000902"];

const activeOfferIds = async (): Promise<string[]> =>
    (await sentOffers(container)).filter((offer) => offer.state === STEAM_OFFER_STATE.ACTIVE).map((offer) => offer.id);

const checkAfterBackoff = async (): Promise<void> => {
    await checkSaleOffer(container);
    fakeClock(container).advance(FIRST_DELAY_MS);
    await checkSaleOffer(container);
};

const givenSaleOffer = async (scenario: Parameters<typeof givenFollowedSale>[1] = {}): Promise<void> => {
    givenFollowedSale(container, scenario);
    await container.getAsync(COMMAND_BUS);
};

const givenDeclined = (overrides: Parameters<typeof givenFollowedSale>[1] = {}): Promise<void> =>
    givenSaleOffer({ offerState: STEAM_OFFER_STATE.DECLINED, ...overrides });

let container: Container;

describe("CheckSaleOfferCommandHandler re-sending", () => {
    beforeEach(async () => {
        container = testContainer();
        jest.spyOn(container.get(LOGGER), "log").mockImplementation(() => {});
        jest.spyOn(container.get(LOGGER), "error").mockImplementation(() => {});
    });

    describe("When the buyer declined while the marketplace still waits for us", () => {
        it("Should wait a short back-off before sending it again", async () => {
            await givenDeclined();

            await checkSaleOffer(container);

            expect(await activeOfferIds()).toEqual([]);
        });

        it("Should send the same buyer a new offer once the back-off passed", async () => {
            await givenDeclined();

            await checkAfterBackoff();

            expect((await sentOffers(container)).filter((offer) => offer.id === REPLACING_OFFER_ID)).toEqual([
                expect.objectContaining({ partner: BUYER_STEAM_ID, state: STEAM_OFFER_STATE.ACTIVE }),
            ]);
        });

        it("Should announce the new offer as sent, so the marketplace is told", async () => {
            await givenDeclined();
            const publishSpy = jest.spyOn(container.get(ASYNC_EVENT_BUS), "publish");

            await checkAfterBackoff();

            expect(publishSpy).toHaveBeenCalledWith([
                expect.objectContaining({
                    name: SaleOfferSentEvent.EVENT_NAME,
                    payload: watchedSaleOffer({ tradeOfferId: REPLACING_OFFER_ID }),
                }),
            ]);
        });

        it("Should give up with an alert when the re-sends do not go out", async () => {
            await givenDeclined();
            jest.spyOn(steamSession(container), "sendOffer").mockRejectedValue(new Error("OfferLimitExceeded"));
            const alertSpy = jest.spyOn(container.get(LOGGER), "error");
            await checkSaleOffer(container);
            await SaleResender.ATTEMPT_DELAYS_MS.reduce(
                (previous, delay) =>
                    previous.then(async () => {
                        fakeClock(container).advance(delay);
                        await checkSaleOffer(container);
                    }),
                Promise.resolve(),
            );

            await checkSaleOffer(container);

            expect([isWatched(container), alertSpy.mock.calls.at(-1)?.[0]]).toEqual([
                false,
                expect.stringContaining("Not re-sending"),
            ]);
        });

        it("Should not send once the buyer declined as many offers as we may re-send", async () => {
            await givenDeclined({
                offers: EARLIER_DECLINED_IDS.map((id) => ourSaleOffer({ id, state: STEAM_OFFER_STATE.DECLINED })),
            });

            await checkAfterBackoff();

            expect(await activeOfferIds()).toEqual([]);
        });
    });

    it("Should not re-send to anyone else than the buyer who declined", async () => {
        await givenDeclined({
            deposits: [
                tradeDeposit({
                    metadata: {
                        ...tradeDeposit().metadata,
                        trade_url: STRANGER_TRADE_URL,
                        partner: buyerPartner({ steam_id: STRANGER_STEAM_ID }),
                    },
                }),
            ],
        });

        await checkAfterBackoff();

        expect([await activeOfferIds(), isWatched(container)]).toEqual([[], false]);
    });

    it("Should not re-send, and alert, once it is too late before the deadline", async () => {
        await givenDeclined();
        const alertSpy = jest.spyOn(container.get(LOGGER), "error");
        fakeClock(container).advance(
            DEPOSIT_EXPIRES_AT_SECONDS * MS_IN_SECOND - Sale.SEND_MARGIN_MS - fakeClock(container).now(),
        );

        await checkSaleOffer(container);

        expect([await activeOfferIds(), isWatched(container), alertSpy.mock.calls.length]).toEqual([[], false, 1]);
    });

    it("Should keep waiting, without re-sending, while the marketplace does not ask for a new offer", async () => {
        await givenDeclined({ deposits: [depositIn(SENT)] });

        await checkAfterBackoff();

        expect([await activeOfferIds(), isWatched(container)]).toEqual([[], true]);
    });

    it("Should raise one alert naming the deposit and deadline when the marketplace does not ask for a new offer", async () => {
        await givenDeclined({ deposits: [depositIn(SENT)] });
        const alertSpy = jest.spyOn(container.get(LOGGER), "error");
        await checkSaleOffer(container);

        await checkSaleOffer(container);

        expect(alertSpy.mock.calls).toEqual([
            [
                expect.stringMatching(
                    new RegExp(
                        `declined.*"${DEPOSIT_ID}".*${new Date(DEPOSIT_EXPIRES_AT_SECONDS * MS_IN_SECOND).toISOString()}`,
                    ),
                ),
            ],
        ]);
    });

    it("Should stop following a declined offer the marketplace no longer lists", async () => {
        await givenDeclined({ deposits: [] });

        await checkSaleOffer(container);

        expect(isWatched(container)).toBe(false);
    });

    it("Should cancel the new offer when the marketplace cancelled the trade while we re-sent", async () => {
        await givenDeclined();
        await checkAfterBackoff();
        csgNow(container).replaceDeposits(depositIn(CANCELED));
        container.get(SALE_OFFER_WATCH).watch(watchedSaleOffer({ tradeOfferId: REPLACING_OFFER_ID }));

        await checkSaleOffer(container, watchedSaleOffer({ tradeOfferId: REPLACING_OFFER_ID }));

        expect(await activeOfferIds()).toEqual([]);
    });

    it("Should confirm an offer left unconfirmed while the marketplace waits for it", async () => {
        await givenSaleOffer({ offerState: STEAM_OFFER_STATE.CREATED_NEEDS_CONFIRMATION });

        await checkSaleOffer(container);

        expect(await activeOfferIds()).toEqual([watchedSaleOffer().tradeOfferId]);
    });
});
