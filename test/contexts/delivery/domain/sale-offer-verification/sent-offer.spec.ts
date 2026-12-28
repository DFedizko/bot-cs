import { ASSET_ID } from "@/contexts/delivery/domain/__builders__/delivery.builder";
import { SentOfferStatus } from "@/contexts/delivery/domain/sale-offer-verification/sent-offer-status";
import { sentOffer, soldItem, UNRELATED_ASSET_ID } from "../__builders__/sent-offer.builder";
import { sale } from "../__builders__/sale.builder";

const OTHER_APP_ID = 440;
const STEAM_UPDATED_AT = Date.parse("2026-10-23T10:24:09.000Z");

describe("SentOffer", () => {
    it("Should tell when Steam last updated it", () => {
        expect(sentOffer({ updatedAt: STEAM_UPDATED_AT }).getUpdatedAt()).toBe(STEAM_UPDATED_AT);
    });

    it("Should give the sold item when it gives the sale's asset", () => {
        expect(sentOffer().givesItemOf(sale())).toBe(true);
    });

    it("Should not give the sold item when it gives only other assets", () => {
        expect(sentOffer({ itemsToGive: [soldItem({ assetId: UNRELATED_ASSET_ID })] }).givesItemOf(sale())).toBe(false);
    });

    it("Should give a CS2 asset it carries from our side", () => {
        expect(sentOffer().givesAsset(ASSET_ID)).toBe(true);
    });

    it("Should not give an asset of another game with the same id", () => {
        expect(sentOffer({ itemsToGive: [soldItem({ appId: OTHER_APP_ID })] }).givesAsset(ASSET_ID)).toBe(false);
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
