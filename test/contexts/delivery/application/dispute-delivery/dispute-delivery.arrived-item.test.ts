import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { AcceptDeliveryOfferCommand } from "@/contexts/delivery/application/accept-delivery-offer/accept-delivery-offer.command";
import { DisputeDeliveryCommand } from "@/contexts/delivery/application/dispute-delivery/dispute-delivery.command";
import type { Delivery } from "@/contexts/delivery/domain/delivery/delivery";
import { TRADE_ID } from "@/contexts/delivery/domain/__builders__/delivery.builder";
import {
    OFFER_ID,
    OTHER_ASSET_ID,
    OTHER_STEAM_ID,
} from "@/contexts/delivery/domain/__builders__/received-offer.builder";
import {
    ACCEPT_OFFER_HANDLER,
    CSG_DELIVERY_HTTP,
    DISPUTE_DELIVERY_HANDLER,
    RECEIVED_OFFERS_GATEWAY,
} from "@/contexts/delivery/external/di/delivery.identifiers";
import { STEAM_OFFER_STATE, type SteamTradeOffer } from "@/contexts/delivery/infrastructure/steam/steam-trade-offer";
import { fakeClock, flushChecks } from "../../__builders__/tracking.builder";
import { steamEconItem, steamTradeOffer } from "../../external/steam/__mocks__/steam-trade-offer.mock";
import { givenDelivery, steamSession } from "../__builders__/delivery-scenario.builder";

const STEAM_DOWN = "ECONNRESET";
const TWO_DAYS_MS = 172_800_000;
const accepted = { state: STEAM_OFFER_STATE.ACCEPTED, updatedAt: null };

const dispute = (container: Container): Promise<void> =>
    container.get(DISPUTE_DELIVERY_HANDLER).handle(new DisputeDeliveryCommand(TRADE_ID));
const spyOnDispute = () => jest.spyOn(container.get(CSG_DELIVERY_HTTP), "disputeTrade");
const acceptDuringLookup = (tracked: Delivery) =>
    jest.spyOn(container.get(RECEIVED_OFFERS_GATEWAY), "listAcceptedSince").mockImplementation(async () => {
        tracked.acceptOffer(OFFER_ID, false);
        return [];
    });

let container: Container;

describe("DisputeDeliveryCommandHandler when the item may have arrived", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should not dispute a purchase whose offer steam already accepted", async () => {
        await givenDelivery(container, { offers: [steamTradeOffer(accepted)] });
        const disputeSpy = spyOnDispute();

        await dispute(container);

        expect(disputeSpy).not.toHaveBeenCalled();
    });

    it("Should not dispute a purchase accepted while it asked steam", async () => {
        const tracked = await givenDelivery(container, { offers: [] });
        acceptDuringLookup(tracked);
        const disputeSpy = spyOnDispute();

        await dispute(container);

        expect(disputeSpy).not.toHaveBeenCalled();
    });

    it("Should not dispute a purchase whose offer is being accepted", async () => {
        await givenDelivery(container);
        const reply = Promise.withResolvers<"accepted">();
        jest.spyOn(steamSession(container), "acceptOffer").mockReturnValue(reply.promise);
        const accepting = container.get(ACCEPT_OFFER_HANDLER).handle(new AcceptDeliveryOfferCommand(TRADE_ID));
        await flushChecks();
        const disputeSpy = spyOnDispute();

        await dispute(container);
        reply.resolve("accepted");
        await accepting;

        expect(disputeSpy).not.toHaveBeenCalled();
    });

    it("Should fail instead of disputing blindly when steam does not answer", async () => {
        await givenDelivery(container);
        jest.spyOn(container.get(RECEIVED_OFFERS_GATEWAY), "listAcceptedSince").mockRejectedValue(
            new Error(STEAM_DOWN),
        );
        const disputeSpy = spyOnDispute();

        await expect(dispute(container)).rejects.toThrow(STEAM_DOWN);

        expect(disputeSpy).not.toHaveBeenCalled();
    });

    it.each<{ scenario: string; change: Partial<SteamTradeOffer> }>([
        { scenario: "carried another item", change: { itemsToReceive: [steamEconItem({ assetid: OTHER_ASSET_ID })] } },
        { scenario: "came from another account", change: { partner: OTHER_STEAM_ID } },
    ])("Should still dispute when the accepted offer $scenario", async ({ change }) => {
        await givenDelivery(container, { offers: [steamTradeOffer({ ...accepted, ...change })] });
        const disputeSpy = spyOnDispute();

        await dispute(container);

        expect(disputeSpy).toHaveBeenCalledTimes(1);
    });

    it("Should still dispute when the offer was accepted days ago", async () => {
        const updatedAt = fakeClock(container).now() - TWO_DAYS_MS;
        await givenDelivery(container, { offers: [steamTradeOffer({ ...accepted, updatedAt })] });
        const disputeSpy = spyOnDispute();

        await dispute(container);

        expect(disputeSpy).toHaveBeenCalledTimes(1);
    });
});
