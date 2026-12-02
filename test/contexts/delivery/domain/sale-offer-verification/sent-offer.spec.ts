import { SentOfferStatus } from "@/contexts/delivery/domain/sale-offer-verification/sent-offer-status";
import { sentOffer, soldItem, UNRELATED_ASSET_ID } from "../__builders__/sent-offer.builder";
import { sale } from "../__builders__/sale.builder";

describe("SentOffer", () => {
    it("Should give the sold item when it gives the sale's asset", () => {
        expect(sentOffer().givesItemOf(sale())).toBe(true);
    });

    it("Should not give the sold item when it gives only other assets", () => {
        expect(sentOffer({ itemsToGive: [soldItem({ assetId: UNRELATED_ASSET_ID })] }).givesItemOf(sale())).toBe(false);
    });

    it("Should need a confirmation only while it waits for one", () => {
        expect(sentOffer({ status: SentOfferStatus.NEEDS_CONFIRMATION }).needsConfirmation()).toBe(true);
    });

    it("Should not need a confirmation once active", () => {
        expect(sentOffer({ status: SentOfferStatus.ACTIVE }).needsConfirmation()).toBe(false);
    });

    it("Should keep its own copy of the items", () => {
        const itemsToGive = [soldItem()];
        const offer = sentOffer({ itemsToGive });

        itemsToGive.push(soldItem({ assetId: UNRELATED_ASSET_ID }));

        expect(offer.getItemsToGive()).toHaveLength(1);
    });
});
