import { PriorSaleOffers } from "@/contexts/delivery/domain/sale-offer-verification/prior-sale-offers";
import { PriorOfferBlock } from "@/contexts/delivery/domain/sale-offer-verification/prior-offer-block";
import { SentOfferStatus } from "@/contexts/delivery/domain/sale-offer-verification/sent-offer-status";
import type { SentOffer } from "@/contexts/delivery/domain/sale-offer-verification/sent-offer";
import { sale, STRANGER_STEAM_ID } from "../__builders__/sale.builder";
import {
    OTHER_SENT_OFFER_ID,
    SENT_OFFER_ID,
    sentOffer,
    soldItem,
    UNRELATED_ASSET_ID,
} from "../__builders__/sent-offer.builder";

const priorOffers = (offers: SentOffer[]): PriorSaleOffers => PriorSaleOffers.of(sale(), offers);
const unrelatedOffer = (): SentOffer =>
    sentOffer({ id: OTHER_SENT_OFFER_ID, itemsToGive: [soldItem({ assetId: UNRELATED_ASSET_ID })] });

describe("PriorSaleOffers", () => {
    it("Should let us send when no offer gives the sold item", () => {
        const offers = priorOffers([unrelatedOffer()]);

        expect(offers.isClear()).toBe(true);
    });

    it("Should not block when no offer gives the sold item", () => {
        const offers = priorOffers([]);

        expect(offers.getBlock()).toBeUndefined();
    });

    it.each([SentOfferStatus.NEEDS_CONFIRMATION, SentOfferStatus.ACTIVE])(
        "Should resume the single verified offer that is %s",
        (status) => {
            const offers = priorOffers([sentOffer({ status }), unrelatedOffer()]);

            expect(offers.getResumable()?.getId()).toBe(SENT_OFFER_ID);
        },
    );

    it("Should not let us send again when an offer can be resumed", () => {
        const offers = priorOffers([sentOffer()]);

        expect(offers.isClear()).toBe(false);
    });

    it("Should have nothing to resume when no offer gives the sold item", () => {
        const offers = priorOffers([unrelatedOffer()]);

        expect(offers.getResumable()).toBeUndefined();
    });

    it.each([
        ["goes to someone else", { partnerSteamId: STRANGER_STEAM_ID }, PriorOfferBlock.SUSPICIOUS_OFFER],
        ["asks for the buyer's items", { itemsToReceive: [soldItem()] }, PriorOfferBlock.SUSPICIOUS_OFFER],
        [
            "gives more than the sold item",
            { itemsToGive: [soldItem(), soldItem({ assetId: UNRELATED_ASSET_ID })] },
            PriorOfferBlock.SUSPICIOUS_OFFER,
        ],
        ["was accepted", { status: SentOfferStatus.ACCEPTED }, PriorOfferBlock.ALREADY_DELIVERED],
        ["was closed", { status: SentOfferStatus.CLOSED }, PriorOfferBlock.PREVIOUS_OFFER_CLOSED],
    ])("Should block sending when an offer giving the sold item %s", (_case, overrides, block) => {
        const offers = priorOffers([sentOffer(overrides)]);

        expect(offers.getBlock()).toBe(block);
    });

    it("Should block sending when several open offers give the sold item", () => {
        const offers = priorOffers([sentOffer(), sentOffer({ id: OTHER_SENT_OFFER_ID })]);

        expect(offers.getBlock()).toBe(PriorOfferBlock.SEVERAL_OPEN_OFFERS);
    });

    it("Should not resume anything while blocked", () => {
        const offers = priorOffers([
            sentOffer(),
            sentOffer({ id: OTHER_SENT_OFFER_ID, status: SentOfferStatus.CLOSED }),
        ]);

        expect(offers.getResumable()).toBeUndefined();
    });

    it("Should report a suspicious offer before any other block", () => {
        const offers = priorOffers([
            sentOffer({ status: SentOfferStatus.ACCEPTED }),
            sentOffer({ id: OTHER_SENT_OFFER_ID, partnerSteamId: STRANGER_STEAM_ID }),
        ]);

        expect(offers.getBlock()).toBe(PriorOfferBlock.SUSPICIOUS_OFFER);
    });

    it("Should report a delivered item before a closed offer", () => {
        const offers = priorOffers([
            sentOffer({ status: SentOfferStatus.CLOSED }),
            sentOffer({ id: OTHER_SENT_OFFER_ID, status: SentOfferStatus.ACCEPTED }),
        ]);

        expect(offers.getBlock()).toBe(PriorOfferBlock.ALREADY_DELIVERED);
    });

    it("Should not let us send while blocked", () => {
        const offers = priorOffers([sentOffer({ status: SentOfferStatus.CLOSED })]);

        expect(offers.isClear()).toBe(false);
    });
});
