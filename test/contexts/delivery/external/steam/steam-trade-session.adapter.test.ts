import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { LOGGER } from "@/packages/external/di/packages.identifiers";
import { ACCEPT_OFFER_HANDLER, DELIVERY_REPOSITORY } from "@/contexts/delivery/external/di/delivery.identifiers";
import { AcceptDeliveryOfferCommand } from "@/contexts/delivery/application/accept-delivery-offer/accept-delivery-offer.command";
import { DeliveryStatus } from "@/contexts/delivery/domain/delivery/delivery-status";
import { awaitingDelivery, TRADE_ID } from "@/contexts/delivery/domain/__builders__/delivery.builder";
import { FakeSteamLibraryOffer, SteamLibrariesFakeAdapter } from "./steam-libraries.fake-adapter";
import { givenRealSteam, realSteamSession } from "./__builders__/steam-trade-session.builder";

const HOLD_ENDS = new Date("2026-12-28T00:00:00.000Z");

const acceptDeliveryOffer = (container: Container): Promise<void> =>
    container.get(ACCEPT_OFFER_HANDLER).handle(new AcceptDeliveryOfferCommand(TRADE_ID));

const givenAwaitingDelivery = async (container: Container, offer: FakeSteamLibraryOffer) => {
    const tracked = awaitingDelivery();
    givenRealSteam(container, new SteamLibrariesFakeAdapter([offer]));
    await container.get(DELIVERY_REPOSITORY).save(tracked);
    return tracked;
};

let container: Container;

describe("SteamTradeSessionAdapter", () => {
    beforeEach(() => {
        container = testContainer();
        jest.spyOn(container.get(LOGGER), "log").mockImplementation(() => {});
    });

    describe("Receiving the seller's offer", () => {
        it("Should accept the matching offer even when steam rate limits its user details page", async () => {
            const offer = new FakeSteamLibraryOffer({ escrowEnds: null });
            const tracked = await givenAwaitingDelivery(container, offer);

            await acceptDeliveryOffer(container);

            expect(tracked.getStatus()).toBe(DeliveryStatus.OFFER_ACCEPTED);
        });

        it("Should never scrape the user details page of a received offer", async () => {
            const offer = new FakeSteamLibraryOffer();
            await givenAwaitingDelivery(container, offer);

            await acceptDeliveryOffer(container);

            expect(offer.userDetailsCalls).toBe(0);
        });

        it("Should refuse an offer steam already holds in escrow", async () => {
            const offer = new FakeSteamLibraryOffer({ escrowEnds: HOLD_ENDS });
            await givenAwaitingDelivery(container, offer);

            await acceptDeliveryOffer(container);

            expect(offer.acceptCalls).toBe(0);
        });
    });

    describe("A steam call that never answers", () => {
        it("Should give up on it after the call timeout", async () => {
            const libraries = new SteamLibrariesFakeAdapter([], { offersNeverAnswer: true });

            const offers = realSteamSession(container, libraries).getReceivedActiveOffers();

            await expect(offers).rejects.toThrow("Steam getOffers timed out");
        });

        it("Should ask steam again on the next call", async () => {
            const libraries = new SteamLibrariesFakeAdapter([], { offersNeverAnswer: true });
            const session = realSteamSession(container, libraries);
            await session.getReceivedActiveOffers().catch(() => {});

            await session.getReceivedActiveOffers().catch(() => {});

            expect(libraries.manager.getOffersCalls).toBe(2);
        });
    });
});
