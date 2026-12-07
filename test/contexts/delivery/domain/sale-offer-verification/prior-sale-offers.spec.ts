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
        ["was cancelled", { status: SentOfferStatus.CANCELLED }, PriorOfferBlock.PREVIOUS_OFFER_CLOSED],
        ["was declined", { status: SentOfferStatus.DECLINED }, PriorOfferBlock.PREVIOUS_OFFER_DECLINED],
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

    describe("When re-sending a declined offer", () => {
        const resending = (offers: SentOffer[], replacedOfferId = SENT_OFFER_ID): PriorSaleOffers =>
            PriorSaleOffers.of(sale(), offers, replacedOfferId);
        const declined = (id: string): SentOffer => sentOffer({ id, status: SentOfferStatus.DECLINED });
        const declinedOffers = (count: number): SentOffer[] =>
            Array.from({ length: count }, (_unused, index) => declined(index === 0 ? SENT_OFFER_ID : `${index}`));

        it("Should not block sending again", () => {
            const offers = resending([declined(SENT_OFFER_ID)]);

            expect(offers.getBlock()).toBeUndefined();
        });

        it("Should have nothing to resume", () => {
            const offers = resending([declined(SENT_OFFER_ID)]);

            expect(offers.getResumable()).toBeUndefined();
        });

        it("Should block once the buyer declined more offers than we may re-send", () => {
            const offers = resending(declinedOffers(PriorSaleOffers.MAX_RESENDS + 1));

            expect(offers.getBlock()).toBe(PriorOfferBlock.RESEND_LIMIT_REACHED);
        });

        it("Should allow the last re-send", () => {
            const offers = resending(declinedOffers(PriorSaleOffers.MAX_RESENDS));

            expect(offers.getBlock()).toBeUndefined();
        });

        it("Should block when the replaced offer is not a declined offer of the item", () => {
            const offers = resending([declined(SENT_OFFER_ID)], OTHER_SENT_OFFER_ID);

            expect(offers.getBlock()).toBe(PriorOfferBlock.REPLACED_OFFER_NOT_DECLINED);
        });

        it("Should resume the open offer already sent in place of the declined one", () => {
            const offers = resending([declined(SENT_OFFER_ID), sentOffer({ id: OTHER_SENT_OFFER_ID })]);

            expect(offers.getResumable()?.getId()).toBe(OTHER_SENT_OFFER_ID);
        });

        it("Should still block a re-send when an offer was cancelled", () => {
            const offers = resending([
                declined(SENT_OFFER_ID),
                sentOffer({ id: OTHER_SENT_OFFER_ID, status: SentOfferStatus.CANCELLED }),
            ]);

            expect(offers.getBlock()).toBe(PriorOfferBlock.PREVIOUS_OFFER_CLOSED);
        });
    });

    it("Should resume the open offer that replaced a declined one when not re-sending", () => {
        const offers = priorOffers([
            sentOffer({ status: SentOfferStatus.DECLINED }),
            sentOffer({ id: OTHER_SENT_OFFER_ID }),
        ]);

        expect(offers.getResumable()?.getId()).toBe(OTHER_SENT_OFFER_ID);
    });
});
