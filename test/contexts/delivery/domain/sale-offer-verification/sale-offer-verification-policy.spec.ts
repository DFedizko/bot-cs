import { SaleOfferVerificationPolicy } from "@/contexts/delivery/domain/sale-offer-verification/sale-offer-verification-policy";
import { SaleOfferRejectionReason } from "@/contexts/delivery/domain/sale-offer-verification/sale-offer-rejection-reason";
import { SentOfferStatus } from "@/contexts/delivery/domain/sale-offer-verification/sent-offer-status";
import { sale, STRANGER_STEAM_ID } from "../__builders__/sale.builder";
import {
    OTHER_SENT_OFFER_ID,
    SENT_OFFER_ID,
    sentOffer,
    soldItem,
    UNRELATED_ASSET_ID,
} from "../__builders__/sent-offer.builder";

const OTHER_APP_ID = 440;
const OTHER_CONTEXT_ID = "6";

const policy = (): SaleOfferVerificationPolicy => SaleOfferVerificationPolicy.forOffer(sale(), SENT_OFFER_ID);

describe("SaleOfferVerificationPolicy", () => {
    it.each([SentOfferStatus.NEEDS_CONFIRMATION, SentOfferStatus.ACTIVE])(
        "Should accept our offer to the buyer with exactly the sold item while it is %s",
        (status) => {
            const verdict = policy().verify(sentOffer({ status }));

            expect(verdict.isAccepted()).toBe(true);
        },
    );

    it("Should name the offer it judged", () => {
        const verdict = policy().verify(sentOffer());

        expect(verdict.getOfferId()).toBe(SENT_OFFER_ID);
    });

    it("Should reject another offer than the one we sent", () => {
        const verdict = policy().verify(sentOffer({ id: OTHER_SENT_OFFER_ID }));

        expect(verdict.getReasons()).toEqual([SaleOfferRejectionReason.WRONG_OFFER]);
    });

    it("Should accept any offer id when it only checks the sale", () => {
        const verdict = SaleOfferVerificationPolicy.forSale(sale()).verify(sentOffer({ id: OTHER_SENT_OFFER_ID }));

        expect(verdict.isAccepted()).toBe(true);
    });

    it("Should reject an offer to someone else than the buyer", () => {
        const verdict = policy().verify(sentOffer({ partnerSteamId: STRANGER_STEAM_ID }));

        expect(verdict.getReasons()).toEqual([SaleOfferRejectionReason.UNEXPECTED_PARTNER]);
    });

    it.each([
        ["no item", []],
        ["two items", [soldItem(), soldItem({ assetId: UNRELATED_ASSET_ID })]],
        ["the sold item twice", [soldItem(), soldItem()]],
        ["another asset", [soldItem({ assetId: UNRELATED_ASSET_ID })]],
        ["another app", [soldItem({ appId: OTHER_APP_ID })]],
        ["another context", [soldItem({ contextId: OTHER_CONTEXT_ID })]],
    ])("Should reject an offer giving %s", (_case, itemsToGive) => {
        const verdict = policy().verify(sentOffer({ itemsToGive }));

        expect(verdict.getReasons()).toEqual([SaleOfferRejectionReason.WRONG_ITEMS]);
    });

    it("Should reject an offer that asks for any of the buyer's items", () => {
        const verdict = policy().verify(sentOffer({ itemsToReceive: [soldItem({ assetId: UNRELATED_ASSET_ID })] }));

        expect(verdict.getReasons()).toEqual([SaleOfferRejectionReason.ASKS_FOR_ITEMS]);
    });

    it.each([SentOfferStatus.ACCEPTED, SentOfferStatus.CLOSED])("Should reject an offer that is %s", (status) => {
        const verdict = policy().verify(sentOffer({ status }));

        expect(verdict.getReasons()).toEqual([SaleOfferRejectionReason.NOT_OPEN]);
    });

    it("Should give every reason an offer breaks", () => {
        const verdict = policy().verify(sentOffer({ partnerSteamId: STRANGER_STEAM_ID, itemsToReceive: [soldItem()] }));

        expect(verdict.getReasons()).toEqual([
            SaleOfferRejectionReason.UNEXPECTED_PARTNER,
            SaleOfferRejectionReason.ASKS_FOR_ITEMS,
        ]);
    });
});
