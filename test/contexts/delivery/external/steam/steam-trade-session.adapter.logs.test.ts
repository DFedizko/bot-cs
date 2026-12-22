import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { logged } from "@/__builders__/logged.builder";
import { ACCEPT_OFFER_HANDLER, DELIVERY_REPOSITORY } from "@/contexts/delivery/external/di/delivery.identifiers";
import { AcceptDeliveryOfferCommand } from "@/contexts/delivery/application/accept-delivery-offer/accept-delivery-offer.command";
import { awaitingDelivery, TRADE_ID } from "@/contexts/delivery/domain/__builders__/delivery.builder";
import { STEAM_LOG_EVENTS } from "@/contexts/delivery/infrastructure/steam/steam.log-events";
import { FAKE_ELAPSED_MS } from "@/packages/external/clock/stopwatch.fake-adapter";
import { RATE_LIMITED_ERROR, SteamLibrariesFakeAdapter } from "./steam-libraries.fake-adapter";
import { givenRealSteam, realSteamSession, RETRY_DELAY_MS } from "./__builders__/steam-trade-session.builder";
import { offerToSend } from "./__mocks__/steam-trade-offer.mock";

const TWO_ATTEMPTS = 2;
const STEAM_DOWN = "ECONNRESET";
const STEAM_ACCOUNT = "buyer";
const GET_OFFERS = "getOffers";
const UNKNOWN_OFFER_ID = "7712345678";

const checkOffers = async (container: Container, failure?: string, maxAttempts = TWO_ATTEMPTS): Promise<void> => {
    givenRealSteam(container, new SteamLibrariesFakeAdapter([], { offersFailWith: failure }), maxAttempts);
    await container.get(DELIVERY_REPOSITORY).save(awaitingDelivery());
    await container
        .get(ACCEPT_OFFER_HANDLER)
        .handle(new AcceptDeliveryOfferCommand(TRADE_ID))
        .catch(() => {});
};

let container: Container;

describe("SteamTradeSessionAdapter logs", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should log each steam call at debug with its latency", async () => {
        await checkOffers(container);

        expect(logged(container).entriesOf(STEAM_LOG_EVENTS.CALL)).toContainEqual({
            level: "debug",
            event: STEAM_LOG_EVENTS.CALL,
            fields: { step: GET_OFFERS, steamAccount: STEAM_ACCOUNT, tradeId: TRADE_ID, latencyMs: FAKE_ELAPSED_MS },
        });
    });

    it("Should log a rate limited step of the trade at warn with how long it backs off", async () => {
        await checkOffers(container, RATE_LIMITED_ERROR);

        expect(logged(container).entriesOf(STEAM_LOG_EVENTS.RATE_LIMITED)).toEqual([
            {
                level: "warn",
                event: STEAM_LOG_EVENTS.RATE_LIMITED,
                fields: { step: GET_OFFERS, steamAccount: STEAM_ACCOUNT, tradeId: TRADE_ID, delayMs: RETRY_DELAY_MS },
                error: expect.objectContaining({ message: RATE_LIMITED_ERROR }),
            },
        ]);
    });

    it("Should log which step of the trade it retries and why", async () => {
        await checkOffers(container, STEAM_DOWN);

        expect(logged(container).entriesOf(STEAM_LOG_EVENTS.CALL_RETRY)).toEqual([
            expect.objectContaining({
                level: "warn",
                fields: { step: GET_OFFERS, steamAccount: STEAM_ACCOUNT, tradeId: TRADE_ID, delayMs: RETRY_DELAY_MS },
                error: expect.objectContaining({ message: STEAM_DOWN }),
            }),
        ]);
    });

    it("Should log which step of the trade failed for good at error, with its latency, error and whether steam rate limited it", async () => {
        await checkOffers(container, RATE_LIMITED_ERROR);

        expect(logged(container).entriesOf(STEAM_LOG_EVENTS.CALL_FAILED)).toEqual([
            {
                level: "error",
                event: STEAM_LOG_EVENTS.CALL_FAILED,
                fields: {
                    step: GET_OFFERS,
                    steamAccount: STEAM_ACCOUNT,
                    tradeId: TRADE_ID,
                    latencyMs: FAKE_ELAPSED_MS,
                    rateLimited: true,
                },
                error: expect.objectContaining({ message: RATE_LIMITED_ERROR }),
            },
        ]);
    });

    it("Should log a sale offer steam refused to send as a failed call, with its error", async () => {
        await realSteamSession(container)
            .sendOffer(offerToSend())
            .catch(() => {});

        expect(logged(container).entriesOf(STEAM_LOG_EVENTS.CALL_FAILED)).toEqual([
            expect.objectContaining({
                level: "error",
                fields: expect.objectContaining({ step: "send", steamAccount: STEAM_ACCOUNT }),
                error: expect.any(Error),
            }),
        ]);
    });

    it("Should name the trade offer of a call about one offer", async () => {
        await realSteamSession(container)
            .getOffer(UNKNOWN_OFFER_ID)
            .catch(() => {});

        expect(logged(container).entriesOf(STEAM_LOG_EVENTS.CALL_FAILED)[0]?.fields).toMatchObject({
            step: "getOffer",
            tradeOfferId: UNKNOWN_OFFER_ID,
        });
    });
});
