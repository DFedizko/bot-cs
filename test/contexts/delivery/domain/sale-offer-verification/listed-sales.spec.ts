import { ListedSales, type ListedSale } from "@/contexts/delivery/domain/sale-offer-verification/listed-sales";
import type { SentOfferProps } from "@/contexts/delivery/domain/sale-offer-verification/sent-offer";
import { SentOfferStatus } from "@/contexts/delivery/domain/sale-offer-verification/sent-offer-status";
import { ASSET_ID } from "../__builders__/delivery.builder";
import { sentOffer, soldItem, UNRELATED_ASSET_ID } from "../__builders__/sent-offer.builder";

const { ACTIVE, CANCELLED, DECLINED } = SentOfferStatus;
const LISTED_AT = Date.parse("2026-03-04T09:00:00.000Z");
const RELISTED_AT = LISTED_AT + 60_000;
const NOW = RELISTED_AT + 60_000;
const OLDER_ID = "999";
const NEWER_ID = "1000";

const listed = (overrides: Partial<ListedSale> = {}): ListedSale => ({
    assetId: ASSET_ID,
    listedAt: LISTED_AT,
    ...overrides,
});
const followed = (sale: ListedSale, offers: Partial<SentOfferProps>[], others: ListedSale[] = []) =>
    new ListedSales([sale, ...others]).offerToFollow(sale, offers.map(sentOffer), NOW)?.getId();

describe("ListedSales", () => {
    it("Should follow no offer when none gives the sold item", () => {
        const itemsToGive = [soldItem({ assetId: UNRELATED_ASSET_ID })];

        expect(followed(listed(), [{ status: ACTIVE, itemsToGive }])).toBeUndefined();
    });

    it("Should follow the open offer rather than a newer ended one", () => {
        const offers = [
            { id: NEWER_ID, status: DECLINED },
            { id: OLDER_ID, status: ACTIVE },
        ];

        expect(followed(listed(), offers)).toBe(OLDER_ID);
    });

    it.each([
        ["first", [NEWER_ID, OLDER_ID]],
        ["last", [OLDER_ID, NEWER_ID]],
    ])("Should follow the latest offer by number, listed %s, when none is open", (_case, ids) => {
        const offers = ids.map((id) => ({ id, status: DECLINED }));

        expect(followed(listed(), offers)).toBe(NEWER_ID);
    });

    it("Should not follow a cancelled offer created before the listing", () => {
        expect(followed(listed(), [{ status: CANCELLED, createdAt: LISTED_AT - 1 }])).toBeUndefined();
    });

    it("Should follow a cancelled offer of unknown creation", () => {
        expect(followed(listed(), [{ id: OLDER_ID, status: CANCELLED, createdAt: null }])).toBe(OLDER_ID);
    });

    describe("When the item is listed again", () => {
        const relisted = listed({ listedAt: RELISTED_AT });
        const offers = [
            { id: OLDER_ID, status: ACTIVE, createdAt: LISTED_AT + 1 },
            { id: NEWER_ID, status: ACTIVE, createdAt: RELISTED_AT + 1 },
        ];

        it("Should follow for the old sale only an offer created before the new listing", () => {
            expect(followed(listed(), offers.toReversed(), [relisted])).toBe(OLDER_ID);
            expect(followed(listed(), [offers[1]], [relisted])).toBeUndefined();
        });

        it("Should follow for the old sale no offer of unknown creation", () => {
            expect(followed(listed(), [{ status: ACTIVE, createdAt: null }], [relisted])).toBeUndefined();
        });

        it("Should follow the new sale's offer for the new sale", () => {
            expect(followed(relisted, [offers[1]], [listed()])).toBe(NEWER_ID);
        });

        it.each([
            ["another item", listed({ assetId: UNRELATED_ASSET_ID, listedAt: RELISTED_AT })],
            ["an unknown listing time", listed({ listedAt: undefined })],
        ])("Should not take a sale with %s for a new listing", (_case, other) => {
            expect(followed(listed(), [offers[1]], [other])).toBe(NEWER_ID);
        });
    });
});
