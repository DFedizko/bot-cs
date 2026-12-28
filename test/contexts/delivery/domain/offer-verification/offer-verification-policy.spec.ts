import { OfferVerificationPolicy } from "@/contexts/delivery/domain/offer-verification/offer-verification-policy";
import type { OfferItem } from "@/contexts/delivery/domain/offer-verification/received-offer";
import { OfferRejectionReason } from "@/contexts/delivery/domain/offer-verification/offer-rejection-reason";
import { ASSET_ID, CASE_NAME, caseItem, delivery } from "../__builders__/delivery.builder";
import {
    caseCopy,
    expectedOfferItem,
    OFFER_ID,
    OTHER_ASSET_ID,
    OTHER_STEAM_ID,
    receivedOffer,
} from "../__builders__/received-offer.builder";

const OTHER_APP_ID = 440;
const THIRD_ASSET_ID = "90000000108";
const OTHER_CASE_NAME = "Kilowatt Case";

const otherSkin: OfferItem = { ...expectedOfferItem, assetId: OTHER_ASSET_ID };

const policy = (sellerKnown = true): OfferVerificationPolicy =>
    OfferVerificationPolicy.forDelivery(delivery(sellerKnown ? {} : { sellerSteamId: undefined }));

describe("OfferVerificationPolicy", () => {
    it("Should accept the offer carrying exactly the expected item from the seller", () => {
        const verdict = policy().verify(receivedOffer());

        expect(verdict.isAccepted()).toBe(true);
    });

    it("Should name the offer it judged", () => {
        const verdict = policy().verify(receivedOffer());

        expect(verdict.getOfferId()).toBe(OFFER_ID);
    });

    describe("Scam: the offer asks for our items", () => {
        const askingOffer = () => receivedOffer({ itemsToGive: [otherSkin] });

        it("Should reject it", () => {
            const verdict = policy().verify(askingOffer());

            expect(verdict.getReasons()).toContain(OfferRejectionReason.ASKS_FOR_OUR_ITEMS);
        });

        it("Should ask to cancel it", () => {
            const verdict = policy().verify(askingOffer());

            expect(verdict.shouldBeCancelled()).toBe(true);
        });
    });

    it("Should not ask to cancel an offer that only carries the wrong item", () => {
        const verdict = policy().verify(receivedOffer({ itemsToReceive: [] }));

        expect(verdict.shouldBeCancelled()).toBe(false);
    });

    it.each([
        { scenario: "is missing the expected item", items: [] },
        { scenario: "carries another asset", items: [otherSkin] },
        { scenario: "carries the asset of another app", items: [{ ...expectedOfferItem, appId: OTHER_APP_ID }] },
        {
            scenario: "carries an extra item",
            items: [expectedOfferItem, otherSkin],
        },
        { scenario: "carries the expected item twice", items: [expectedOfferItem, expectedOfferItem] },
    ])("Should reject an offer that $scenario", ({ items }) => {
        const verdict = policy().verify(receivedOffer({ itemsToReceive: items }));

        expect(verdict.getReasons()).toEqual([OfferRejectionReason.WRONG_ITEMS]);
    });

    describe("Another copy of a bought case", () => {
        const casePolicy = () => OfferVerificationPolicy.forDelivery(delivery({ expectedItem: caseItem() }));
        const unknownSellerPolicy = () =>
            OfferVerificationPolicy.forDelivery(delivery({ expectedItem: caseItem(), sellerSteamId: undefined }));

        it("Should accept an identical copy from the seller", () => {
            const verdict = casePolicy().verify(receivedOffer({ itemsToReceive: [caseCopy()] }));

            expect(verdict.isAccepted()).toBe(true);
        });

        it.each([
            { scenario: "is not a commodity", items: [caseCopy({ isCommodity: false })] },
            { scenario: "has another name", items: [caseCopy({ marketHashName: OTHER_CASE_NAME })] },
            {
                scenario: "has the name in another letter case",
                items: [caseCopy({ marketHashName: CASE_NAME.toLowerCase() })],
            },
            { scenario: "belongs to another app", items: [caseCopy({ appId: OTHER_APP_ID })] },
            { scenario: "comes with a second copy", items: [caseCopy(), caseCopy({ assetId: THIRD_ASSET_ID })] },
        ])("Should reject a copy that $scenario", ({ items }) => {
            const verdict = casePolicy().verify(receivedOffer({ itemsToReceive: items }));

            expect(verdict.getReasons()).toEqual([OfferRejectionReason.WRONG_ITEMS]);
        });

        it.each([
            {
                scenario: "from another seller",
                overrides: { partnerSteamId: OTHER_STEAM_ID },
                reason: OfferRejectionReason.UNEXPECTED_PARTNER,
            },
            {
                scenario: "asking for one of ours",
                overrides: { itemsToGive: [otherSkin] },
                reason: OfferRejectionReason.ASKS_FOR_OUR_ITEMS,
            },
            { scenario: "on hold", overrides: { isOnHold: true }, reason: OfferRejectionReason.TRADE_HOLD },
        ])("Should reject an identical copy $scenario", ({ overrides, reason }) => {
            const verdict = casePolicy().verify(receivedOffer({ itemsToReceive: [caseCopy()], ...overrides }));

            expect(verdict.getReasons()).toEqual([reason]);
        });

        it("Should reject an identical copy when the seller is unknown", () => {
            const verdict = unknownSellerPolicy().verify(receivedOffer({ itemsToReceive: [caseCopy()] }));

            expect(verdict.getReasons()).toEqual([OfferRejectionReason.WRONG_ITEMS]);
        });

        it("Should accept the exact case when the seller is unknown", () => {
            const exactCase = caseCopy({ assetId: ASSET_ID });

            const verdict = unknownSellerPolicy().verify(receivedOffer({ itemsToReceive: [exactCase] }));

            expect(verdict.isAccepted()).toBe(true);
        });
    });

    describe("Scam: a look-alike offer from another account", () => {
        it("Should reject it when the seller is known", () => {
            const verdict = policy().verify(receivedOffer({ partnerSteamId: OTHER_STEAM_ID }));

            expect(verdict.getReasons()).toEqual([OfferRejectionReason.UNEXPECTED_PARTNER]);
        });

        it("Should not judge the partner when the seller is unknown", () => {
            const verdict = policy(false).verify(receivedOffer({ partnerSteamId: OTHER_STEAM_ID }));

            expect(verdict.isAccepted()).toBe(true);
        });
    });

    it("Should reject an offer with a trade hold", () => {
        const verdict = policy().verify(receivedOffer({ isOnHold: true }));

        expect(verdict.getReasons()).toEqual([OfferRejectionReason.TRADE_HOLD]);
    });

    it("Should reject an offer that is not active", () => {
        const verdict = policy().verify(receivedOffer({ isActive: false }));

        expect(verdict.getReasons()).toEqual([OfferRejectionReason.NOT_ACTIVE]);
    });

    it("Should reject a glitched offer", () => {
        const verdict = policy().verify(receivedOffer({ isGlitched: true }));

        expect(verdict.getReasons()).toEqual([OfferRejectionReason.GLITCHED]);
    });

    it("Should give every reason an offer fails", () => {
        const verdict = policy().verify(
            receivedOffer({ partnerSteamId: OTHER_STEAM_ID, isGlitched: true, itemsToReceive: [] }),
        );

        expect(verdict.getReasons()).toEqual([
            OfferRejectionReason.WRONG_ITEMS,
            OfferRejectionReason.UNEXPECTED_PARTNER,
            OfferRejectionReason.GLITCHED,
        ]);
    });
});
