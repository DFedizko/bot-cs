import type { SteamOffersCallback } from "@/contexts/delivery/external/steam/steam-libraries";
import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { ACCEPT_OFFER_HANDLER, DELIVERY_REPOSITORY } from "@/contexts/delivery/external/di/delivery.identifiers";
import { AcceptDeliveryOfferCommand } from "@/contexts/delivery/application/accept-delivery-offer/accept-delivery-offer.command";
import { DeliveryStatus } from "@/contexts/delivery/domain/delivery/delivery-status";
import { awaitingDelivery, TRADE_ID } from "@/contexts/delivery/domain/__builders__/delivery.builder";
import { FakeSteamLibraryOffer, SteamLibrariesFakeAdapter } from "./steam-libraries.fake-adapter";
import { steamEconItem } from "./__mocks__/steam-trade-offer.mock";
import { givenRealSteam, realSteamSession } from "./__builders__/steam-trade-session.builder";

const ODD_COMMODITY = "1" as unknown as boolean;
const HOLD_ENDS = new Date("2026-12-28T00:00:00.000Z");

const acceptDeliveryOffer = (container: Container): Promise<void> =>
    container.get(ACCEPT_OFFER_HANDLER).handle(new AcceptDeliveryOfferCommand(TRADE_ID));

const givenAwaitingDelivery = async (container: Container, offer: FakeSteamLibraryOffer) => {
    const tracked = awaitingDelivery();
    givenRealSteam(container, new SteamLibrariesFakeAdapter([offer]));
    await container.get(DELIVERY_REPOSITORY).save(tracked);
    return tracked;
};

const MAX_ATTEMPTS = 4;
const RATE_LIMITED = new Error("HTTP error 429");
const SESSION_EXPIRED = new Error("Not Logged In");

const answerWith = (error: Error, args: unknown[]): void => (args.at(-1) as SteamOffersCallback)(error, [], []);

let container: Container;

describe("SteamTradeSessionAdapter", () => {
    beforeEach(() => {
        container = testContainer();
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

    it("Should ask steam for the received offers changed since a time", async () => {
        const libraries = new SteamLibrariesFakeAdapter();
        const getOffersSpy = jest.spyOn(libraries.manager, "getOffers");

        const offers = await realSteamSession(container, libraries).getReceivedOffersSince(HOLD_ENDS);

        expect(offers).toHaveLength(1);
        expect(getOffersSpy).toHaveBeenCalledWith(expect.any(Number), HOLD_ENDS, expect.any(Function));
    });

    describe("Asking which offers were accepted when steam fails", () => {
        const sessionWithRetries = () => realSteamSession(container, libraries, MAX_ATTEMPTS);
        let libraries: SteamLibrariesFakeAdapter;

        beforeEach(() => {
            libraries = new SteamLibrariesFakeAdapter([new FakeSteamLibraryOffer()]);
        });

        it("Should fail at once, so a dispute never waits for the retries", async () => {
            const getOffersSpy = jest
                .spyOn(libraries.manager, "getOffers")
                .mockImplementation((_filter, ...rest) => answerWith(RATE_LIMITED, rest));

            await expect(sessionWithRetries().getReceivedOffersSince(HOLD_ENDS)).rejects.toThrow(RATE_LIMITED);

            expect(getOffersSpy).toHaveBeenCalledTimes(1);
        });

        it("Should log in again next time when the session expired", async () => {
            const session = sessionWithRetries();
            jest.spyOn(libraries.manager, "getOffers").mockImplementationOnce((_filter, ...rest) =>
                answerWith(SESSION_EXPIRED, rest),
            );
            await session.getReceivedOffersSince(HOLD_ENDS).catch(() => {});
            const webLogOnSpy = jest.spyOn(libraries.client, "webLogOn");

            await session.getReceivedOffersSince(HOLD_ENDS);

            expect(webLogOnSpy).toHaveBeenCalledTimes(1);
        });
    });

    describe("Telling commodities apart", () => {
        it.each([
            { scenario: "marks as a commodity", commodity: true, expected: true },
            { scenario: "marks as not a commodity", commodity: false, expected: false },
            { scenario: "gives no commodity flag", commodity: undefined, expected: false },
            { scenario: "gives an odd commodity flag", commodity: ODD_COMMODITY, expected: false },
        ])("Should read commodity as $expected for an item steam $scenario", async ({ commodity, expected }) => {
            const offer = new FakeSteamLibraryOffer({ item: { ...steamEconItem(), commodity } });
            const session = realSteamSession(container, new SteamLibrariesFakeAdapter([offer]));

            const [received] = await session.getReceivedActiveOffers();

            expect(received.itemsToReceive[0].commodity).toBe(expected);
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
