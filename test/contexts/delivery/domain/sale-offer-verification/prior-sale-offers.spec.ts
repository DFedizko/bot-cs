import { PriorSaleOffers } from "@/contexts/delivery/domain/sale-offer-verification/prior-sale-offers";
import { PriorOfferBlock } from "@/contexts/delivery/domain/sale-offer-verification/prior-offer-block";
import { SentOfferStatus } from "@/contexts/delivery/domain/sale-offer-verification/sent-offer-status";
import type { SentOffer } from "@/contexts/delivery/domain/sale-offer-verification/sent-offer";
import { BUYER_STEAM_ID, sale, STRANGER_STEAM_ID } from "../__builders__/sale.builder";
import {
    OTHER_SENT_OFFER_ID,
    SENT_OFFER_ID,
    sentOffer,
    soldItem,
    UNRELATED_ASSET_ID,
} from "../__builders__/sent-offer.builder";

const LISTED_AT = Date.parse("2025-02-24T20:50:00.000Z");
const NOW = LISTED_AT + 60_000;
const BEFORE_LISTING = LISTED_AT - 1;
const AFTER_LISTING = LISTED_AT + 1;
const { ACCEPTED, ACTIVE, CANCELLED, CLOSED, DECLINED } = SentOfferStatus;

const priorOffers = (offers: SentOffer[], replacedOfferId?: string): PriorSaleOffers =>
    PriorSaleOffers.of(sale().withListing(LISTED_AT), offers, NOW, replacedOfferId);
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
            priorOffers(offers, replacedOfferId);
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

    describe("When the item was already sold and listed again", () => {
        const declinedAt = (createdAt: number, count: number): SentOffer[] =>
            Array.from({ length: count }, (_unused, index) =>
                sentOffer({ id: `${createdAt}${index}`, status: DECLINED, createdAt }),
            );

        it.each([
            [CANCELLED, BUYER_STEAM_ID],
            [CANCELLED, STRANGER_STEAM_ID],
            [CLOSED, BUYER_STEAM_ID],
            [CLOSED, STRANGER_STEAM_ID],
            [DECLINED, BUYER_STEAM_ID],
            [DECLINED, STRANGER_STEAM_ID],
        ])("Should ignore an earlier sale's %s offer to %s", (status, partnerSteamId) => {
            const offers = priorOffers([sentOffer({ status, partnerSteamId, createdAt: BEFORE_LISTING })]);

            expect(offers.isClear()).toBe(true);
            expect(offers.getBlock()).toBeUndefined();
        });

        it.each([
            [ACCEPTED, BUYER_STEAM_ID, PriorOfferBlock.ALREADY_DELIVERED],
            [ACCEPTED, STRANGER_STEAM_ID, PriorOfferBlock.SUSPICIOUS_OFFER],
            [ACTIVE, STRANGER_STEAM_ID, PriorOfferBlock.SUSPICIOUS_OFFER],
        ])("Should still block on an old %s offer to %s", (status, partnerSteamId, block) => {
            const offers = priorOffers([sentOffer({ status, partnerSteamId, createdAt: BEFORE_LISTING })]);

            expect(offers.getBlock()).toBe(block);
        });

        it("Should resume, and never add to, an old offer still open to the same buyer", () => {
            const offers = priorOffers([sentOffer({ status: ACTIVE, createdAt: BEFORE_LISTING })]);

            expect(offers.getResumable()?.getId()).toBe(SENT_OFFER_ID);
        });

        it.each([
            [CANCELLED, BUYER_STEAM_ID, PriorOfferBlock.PREVIOUS_OFFER_CLOSED],
            [CLOSED, BUYER_STEAM_ID, PriorOfferBlock.PREVIOUS_OFFER_CLOSED],
            [DECLINED, BUYER_STEAM_ID, PriorOfferBlock.PREVIOUS_OFFER_DECLINED],
            [CANCELLED, STRANGER_STEAM_ID, PriorOfferBlock.SUSPICIOUS_OFFER],
        ])("Should block on the current sale's %s offer to %s", (status, partnerSteamId, block) => {
            const offers = priorOffers([
                sentOffer({ id: OTHER_SENT_OFFER_ID, status: CANCELLED, createdAt: BEFORE_LISTING }),
                sentOffer({ status, partnerSteamId, createdAt: AFTER_LISTING }),
            ]);

            expect(offers.getBlock()).toBe(block);
        });

        it("Should block when the marketplace doesn't say when the item was listed", () => {
            const cancelled = sentOffer({ status: CANCELLED, createdAt: BEFORE_LISTING });

            const offers = PriorSaleOffers.of(sale(), [cancelled], NOW);

            expect(offers.getBlock()).toBe(PriorOfferBlock.PREVIOUS_OFFER_CLOSED);
        });

        it("Should not count an earlier sale's declines for the resend limit", () => {
            const current = declinedAt(AFTER_LISTING, PriorSaleOffers.MAX_RESENDS);
            const earlier = declinedAt(BEFORE_LISTING, PriorSaleOffers.MAX_RESENDS);

            const offers = priorOffers([...earlier, ...current], current[0].getId());

            expect(offers.getBlock()).toBeUndefined();
        });

        it("Should still count every decline of the current sale for the resend limit", () => {
            const current = declinedAt(AFTER_LISTING, PriorSaleOffers.MAX_RESENDS + 1);

            const offers = priorOffers([...declinedAt(BEFORE_LISTING, 1), ...current], current[0].getId());

            expect(offers.getBlock()).toBe(PriorOfferBlock.RESEND_LIMIT_REACHED);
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
