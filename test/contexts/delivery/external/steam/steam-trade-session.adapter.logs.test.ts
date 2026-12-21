import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { LOGGER } from "@/packages/external/di/packages.identifiers";
import { ACCEPT_OFFER_HANDLER, DELIVERY_REPOSITORY } from "@/contexts/delivery/external/di/delivery.identifiers";
import { AcceptDeliveryOfferCommand } from "@/contexts/delivery/application/accept-delivery-offer/accept-delivery-offer.command";
import { awaitingDelivery, TRADE_ID } from "@/contexts/delivery/domain/__builders__/delivery.builder";
import { RATE_LIMITED_ERROR, SteamLibrariesFakeAdapter } from "./steam-libraries.fake-adapter";
import { givenRealSteam, RETRY_DELAY_MS } from "./__builders__/steam-trade-session.builder";

const TWO_ATTEMPTS = 2;
const MS_IN_SECOND = 1000;
const STEAM_DOWN = "ECONNRESET";

const checkOffers = async (container: Container, failure: string, maxAttempts = TWO_ATTEMPTS): Promise<void> => {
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

    it("Should say steam rate limited a step of the trade and how long it backs off", async () => {
        const loggerSpy = jest.spyOn(container.get(LOGGER), "log").mockImplementation(() => {});

        await checkOffers(container, RATE_LIMITED_ERROR);

        expect(loggerSpy).toHaveBeenCalledWith(
            `Steam rate limited getOffers for trade "${TRADE_ID}" of "buyer" (${RATE_LIMITED_ERROR}), backing off for ${RETRY_DELAY_MS / MS_IN_SECOND}s`,
        );
    });

    it("Should say which step of the trade it retries and why", async () => {
        const loggerSpy = jest.spyOn(container.get(LOGGER), "log").mockImplementation(() => {});

        await checkOffers(container, STEAM_DOWN);

        expect(loggerSpy).toHaveBeenCalledWith(
            `Steam getOffers for trade "${TRADE_ID}" of "buyer" failed: ${STEAM_DOWN}, retrying in ${RETRY_DELAY_MS / MS_IN_SECOND}s`,
        );
    });

    it("Should say which step of the trade failed for good and why", async () => {
        const loggerSpy = jest.spyOn(container.get(LOGGER), "log").mockImplementation(() => {});

        await checkOffers(container, RATE_LIMITED_ERROR);

        expect(loggerSpy).toHaveBeenCalledWith(
            `Steam getOffers for trade "${TRADE_ID}" of "buyer" failed: ${RATE_LIMITED_ERROR}, giving up`,
        );
    });
});
