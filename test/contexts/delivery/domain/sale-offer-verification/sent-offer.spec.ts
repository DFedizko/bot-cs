import { ASSET_ID } from "@/contexts/delivery/domain/__builders__/delivery.builder";
import { SentOfferStatus } from "@/contexts/delivery/domain/sale-offer-verification/sent-offer-status";
import { sentOffer, soldItem, UNRELATED_ASSET_ID } from "../__builders__/sent-offer.builder";
import { sale } from "../__builders__/sale.builder";

const OTHER_APP_ID = 440;
const LISTED_AT = Date.parse("2026-03-04T09:00:00.000Z");
const NOW = LISTED_AT + 60_000;
const STEAM_UPDATED_AT = Date.parse("2026-10-23T10:24:09.000Z");

describe("SentOffer", () => {
    it("Should tell when Steam last updated it", () => {
        expect(sentOffer({ updatedAt: STEAM_UPDATED_AT }).getUpdatedAt()).toBe(STEAM_UPDATED_AT);
    });

    describe("When telling an earlier sale's offer from the current sale's", () => {
        const { ACCEPTED, ACTIVE, CANCELLED, CLOSED, DECLINED, NEEDS_CONFIRMATION } = SentOfferStatus;
        const BEFORE = LISTED_AT - 1;

        it.each([CANCELLED, CLOSED, DECLINED])(
            "Should be an earlier sale's when it was %s and created before the listing",
            (status) => {
                const offer = sentOffer({ status, createdAt: BEFORE });

                expect(offer.isFromEarlierSale(LISTED_AT, NOW)).toBe(true);
            },
        );

        it.each([NEEDS_CONFIRMATION, ACTIVE, ACCEPTED])(
            "Should never be an earlier sale's while it is %s, whatever its age",
            (status) => {
                const offer = sentOffer({ status, createdAt: BEFORE });

                expect(offer.isFromEarlierSale(LISTED_AT, NOW)).toBe(false);
            },
        );

        it.each([
            ["was created after the listing", LISTED_AT + 1, LISTED_AT],
            ["was created at the time of the listing", LISTED_AT, LISTED_AT],
            ["has no creation time", null, LISTED_AT],
            ["has an invalid creation time", Number.NaN, LISTED_AT],
            ["has an empty creation time", 0, LISTED_AT],
            ["is compared with an unknown listing", BEFORE, undefined],
            ["is compared with an invalid listing", BEFORE, Number.NaN],
            ["is compared with a listing in the future", BEFORE, NOW + 1],
        ])("Should not be an earlier sale's when it %s", (_case, createdAt, listedAt) => {
            const offer = sentOffer({ status: CANCELLED, createdAt });

            expect(offer.isFromEarlierSale(listedAt, NOW)).toBe(false);
        });

        it("Should go by its creation, not by its last change", () => {
            const offer = sentOffer({ status: CANCELLED, createdAt: BEFORE, updatedAt: LISTED_AT + 1 });

            expect(offer.isFromEarlierSale(LISTED_AT, NOW)).toBe(true);
        });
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
