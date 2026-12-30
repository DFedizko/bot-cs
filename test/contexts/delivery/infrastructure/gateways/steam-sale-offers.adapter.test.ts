import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { SALE_OFFERS, STEAM_SESSIONS } from "@/contexts/delivery/external/di/delivery.identifiers";
import { SteamSessionsFakeAdapter } from "@/contexts/delivery/external/steam/steam-sessions.fake-adapter";
import { STEAM_OFFER_STATE, type SteamOfferState } from "@/contexts/delivery/infrastructure/steam/steam-trade-offer";
import { SentOfferStatus } from "@/contexts/delivery/domain/sale-offer-verification/sent-offer-status";
import { ACCOUNT_ID, ASSET_ID } from "../../domain/__builders__/delivery.builder";
import { BUYER_STEAM_ID, BUYER_TRADE_URL } from "../../domain/__builders__/sale.builder";
import { soldItem, UNRELATED_ASSET_ID } from "../../domain/__builders__/sent-offer.builder";
import {
    STEAM_OFFER_CREATED_AT,
    STEAM_OFFER_UPDATED_AT,
    steamEconItem,
    steamTradeOffer,
} from "../../external/steam/__mocks__/steam-trade-offer.mock";

const SENT_ID = "7555000444";
const EPOCH_MS = 0;
const STATUSES: [SteamOfferState, SentOfferStatus][] = [
    [STEAM_OFFER_STATE.CREATED_NEEDS_CONFIRMATION, SentOfferStatus.NEEDS_CONFIRMATION],
    [STEAM_OFFER_STATE.ACTIVE, SentOfferStatus.ACTIVE],
    [STEAM_OFFER_STATE.ACCEPTED, SentOfferStatus.ACCEPTED],
    [STEAM_OFFER_STATE.IN_ESCROW, SentOfferStatus.ACCEPTED],
    [STEAM_OFFER_STATE.DECLINED, SentOfferStatus.DECLINED],
    [STEAM_OFFER_STATE.CANCELED, SentOfferStatus.CANCELLED],
    [STEAM_OFFER_STATE.EXPIRED, SentOfferStatus.DECLINED],
    [STEAM_OFFER_STATE.INVALID_ITEMS, SentOfferStatus.CLOSED],
    [STEAM_OFFER_STATE.CANCELED_BY_SECOND_FACTOR, SentOfferStatus.CANCELLED],
    [STEAM_OFFER_STATE.COUNTERED, SentOfferStatus.CLOSED],
    [STEAM_OFFER_STATE.INVALID, SentOfferStatus.CLOSED],
];

const sentSteamOffer = (state: SteamOfferState) =>
    steamTradeOffer({
        id: SENT_ID,
        partner: BUYER_STEAM_ID,
        state,
        isOurOffer: true,
        itemsToGive: [steamEconItem()],
        itemsToReceive: [],
    });

let container: Container;

const givenSteam = (...offers: ReturnType<typeof steamTradeOffer>[]): void => {
    container
        .rebind(STEAM_SESSIONS)
        .toConstantValue(new SteamSessionsFakeAdapter(offers, { inventory: [steamEconItem()] }));
};

describe("SteamSaleOffersAdapter", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it.each(STATUSES)("Should read Steam state %p as %p", async (state, status) => {
        givenSteam(sentSteamOffer(state));

        const offer = await container.get(SALE_OFFERS).getSent(ACCOUNT_ID, SENT_ID);

        expect(offer.status).toBe(status);
    });

    it("Should read a sent offer in the sale's terms", async () => {
        givenSteam(sentSteamOffer(STEAM_OFFER_STATE.ACTIVE));

        const offer = await container.get(SALE_OFFERS).getSent(ACCOUNT_ID, SENT_ID);

        expect(offer).toEqual({
            id: SENT_ID,
            partnerSteamId: BUYER_STEAM_ID,
            status: SentOfferStatus.ACTIVE,
            itemsToGive: [soldItem()],
            itemsToReceive: [],
            createdAt: STEAM_OFFER_CREATED_AT,
            updatedAt: STEAM_OFFER_UPDATED_AT,
        });
    });

    it("Should list only the offers we sent", async () => {
        givenSteam(sentSteamOffer(STEAM_OFFER_STATE.ACTIVE), steamTradeOffer());

        const offers = await container.get(SALE_OFFERS).listSentSince(ACCOUNT_ID, EPOCH_MS);

        expect(offers.map((offer) => offer.id)).toEqual([SENT_ID]);
    });

    it("Should send the sold item to the trade url and give the new offer's id", async () => {
        givenSteam();
        const gateway = container.get(SALE_OFFERS);

        const offerId = await gateway.send(ACCOUNT_ID, {
            tradeUrl: BUYER_TRADE_URL,
            partnerSteamId: BUYER_STEAM_ID,
            item: soldItem(),
        });

        expect((await gateway.getSent(ACCOUNT_ID, offerId)).itemsToGive).toEqual([soldItem()]);
    });

    it("Should confirm the offer on Steam", async () => {
        givenSteam(sentSteamOffer(STEAM_OFFER_STATE.CREATED_NEEDS_CONFIRMATION));
        const gateway = container.get(SALE_OFFERS);

        await gateway.confirm(ACCOUNT_ID, SENT_ID);

        expect((await gateway.getSent(ACCOUNT_ID, SENT_ID)).status).toBe(SentOfferStatus.ACTIVE);
    });

    it("Should cancel the sent offer on Steam", async () => {
        givenSteam(sentSteamOffer(STEAM_OFFER_STATE.ACTIVE));
        const gateway = container.get(SALE_OFFERS);

        await gateway.cancel(ACCOUNT_ID, SENT_ID);

        expect((await gateway.getSent(ACCOUNT_ID, SENT_ID)).status).toBe(SentOfferStatus.CANCELLED);
    });

    it("Should hold an asset that is tradable in the inventory", async () => {
        givenSteam();

        const holds = await container.get(SALE_OFFERS).holdsTradable(ACCOUNT_ID, soldItem({ assetId: ASSET_ID }));

        expect(holds).toBe(true);
    });

    it("Should not hold an asset missing from the tradable inventory", async () => {
        givenSteam();

        const holds = await container
            .get(SALE_OFFERS)
            .holdsTradable(ACCOUNT_ID, soldItem({ assetId: UNRELATED_ASSET_ID }));

        expect(holds).toBe(false);
    });
});
