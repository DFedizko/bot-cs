import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { logged } from "@/__builders__/logged.builder";
import { DELIVERY_LOG_EVENTS } from "@/contexts/delivery/application/delivery.log-events";
import { SALE_OFFERS, STEAM_SESSIONS } from "@/contexts/delivery/external/di/delivery.identifiers";
import { SteamSessionsFakeAdapter } from "@/contexts/delivery/external/steam/steam-sessions.fake-adapter";
import { SentOfferStatus } from "@/contexts/delivery/domain/sale-offer-verification/sent-offer-status";
import { ACCOUNT_ID } from "../../domain/__builders__/delivery.builder";
import { BUYER_STEAM_ID, BUYER_TRADE_URL, TRADE_TOKEN } from "../../domain/__builders__/sale.builder";
import { soldItem } from "../../domain/__builders__/sent-offer.builder";
import { steamEconItem } from "../../external/steam/__mocks__/steam-trade-offer.mock";
import { steamSession } from "../../application/__builders__/delivery-scenario.builder";

const DRY_RUN_ENV = "development";
const EPOCH_MS = 0;
const REAL_OFFER_ID = "7555000777";
const offerToSend = () => ({ tradeUrl: BUYER_TRADE_URL, partnerSteamId: BUYER_STEAM_ID, item: soldItem() });

const dryRuns = (container: Container) => logged(container).entriesOf(DELIVERY_LOG_EVENTS.DRY_RUN);

let container: Container;

describe("SteamSaleOffersDryRunAdapter", () => {
    beforeEach(() => {
        container = testContainer(DRY_RUN_ENV);
        container
            .rebind(STEAM_SESSIONS)
            .toConstantValue(new SteamSessionsFakeAdapter([], { inventory: [steamEconItem()] }));
    });

    it("Should never send or confirm an offer on Steam", async () => {
        const session = steamSession(container);
        const spies = [jest.spyOn(session, "sendOffer"), jest.spyOn(session, "confirmOffer")];
        const gateway = container.get(SALE_OFFERS);

        await gateway.confirm(ACCOUNT_ID, await gateway.send(ACCOUNT_ID, offerToSend()));

        expect(spies.map((spy) => spy.mock.calls.length)).toEqual([0, 0]);
    });

    it("Should log the offer it would send without the trade token", async () => {
        await container.get(SALE_OFFERS).send(ACCOUNT_ID, offerToSend());

        const [{ fields }] = dryRuns(container);
        expect(fields).toMatchObject({
            action: "send_sale_offer",
            accountId: ACCOUNT_ID,
            partnerSteamId: BUYER_STEAM_ID,
        });
        expect(JSON.stringify(fields)).not.toContain(TRADE_TOKEN);
    });

    it("Should log the confirmation it would make", async () => {
        const gateway = container.get(SALE_OFFERS);
        const offerId = await gateway.send(ACCOUNT_ID, offerToSend());

        await gateway.confirm(ACCOUNT_ID, offerId);

        expect(dryRuns(container).at(-1)?.fields).toEqual({
            action: "confirm_sale_offer",
            accountId: ACCOUNT_ID,
            tradeOfferId: offerId,
        });
    });

    it("Should read back the offer it would have sent, waiting for a confirmation", async () => {
        const gateway = container.get(SALE_OFFERS);
        const offerId = await gateway.send(ACCOUNT_ID, offerToSend());

        const offer = await gateway.getSent(ACCOUNT_ID, offerId);

        expect(offer).toEqual({
            id: offerId,
            partnerSteamId: BUYER_STEAM_ID,
            status: SentOfferStatus.NEEDS_CONFIRMATION,
            itemsToGive: [soldItem()],
            itemsToReceive: [],
            createdAt: null,
            updatedAt: null,
        });
    });

    it("Should list the offer it would have sent, so it is sent only once", async () => {
        const gateway = container.get(SALE_OFFERS);
        const offerId = await gateway.send(ACCOUNT_ID, offerToSend());

        const offers = await gateway.listSentSince(ACCOUNT_ID, EPOCH_MS);

        expect(offers.map((offer) => offer.id)).toEqual([offerId]);
    });

    it("Should show the would-be offer as active once it would be confirmed", async () => {
        const gateway = container.get(SALE_OFFERS);
        const offerId = await gateway.send(ACCOUNT_ID, offerToSend());
        await gateway.confirm(ACCOUNT_ID, offerId);

        const offer = await gateway.getSent(ACCOUNT_ID, offerId);

        expect(offer.status).toBe(SentOfferStatus.ACTIVE);
    });

    it("Should never cancel an offer on Steam", async () => {
        const cancelSpy = jest.spyOn(steamSession(container), "cancelOffer");

        await container.get(SALE_OFFERS).cancel(ACCOUNT_ID, REAL_OFFER_ID);

        expect(cancelSpy).not.toHaveBeenCalled();
    });

    it("Should log the cancellation it would make", async () => {
        await container.get(SALE_OFFERS).cancel(ACCOUNT_ID, REAL_OFFER_ID);

        expect(dryRuns(container).at(-1)?.fields).toEqual({
            action: "cancel_sale_offer",
            accountId: ACCOUNT_ID,
            tradeOfferId: REAL_OFFER_ID,
        });
    });

    it("Should show the would-be offer as cancelled once it would be cancelled", async () => {
        const gateway = container.get(SALE_OFFERS);
        const offerId = await gateway.send(ACCOUNT_ID, offerToSend());
        await gateway.cancel(ACCOUNT_ID, offerId);

        const offer = await gateway.getSent(ACCOUNT_ID, offerId);

        expect(offer.status).toBe(SentOfferStatus.CANCELLED);
    });

    it("Should still read the real inventory", async () => {
        const holds = await container.get(SALE_OFFERS).holdsTradable(ACCOUNT_ID, soldItem());

        expect(holds).toBe(true);
    });
});
