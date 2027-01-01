import { describe, expect, it } from "bun:test";
import {
    auctionEndedEntry,
    bidPlacedEntry,
    decidedEntry,
    tradeEntry,
} from "@/features/auctions/__builders__/activity-entries.builder";
import { NOW, SECOND } from "@/features/auctions/__builders__/auction-times";
import { foldActivity } from "@/features/auctions/__builders__/fold-activity";
import { itemDetailsBuilder } from "@/features/auctions/__builders__/item-details.builder";

const CATALOG = itemDetailsBuilder({
    imageUrl: "https://images.test/catalog.png",
    type: "Skin",
    rarity: "Covert",
    wearName: "Field-Tested",
});
const LIVE = itemDetailsBuilder({ imageUrl: "https://images.test/live.png", wearFloat: 0.21 });
const BOTH = { ...CATALOG, imageUrl: LIVE.imageUrl, wearFloat: LIVE.wearFloat };

describe("applyActivityMessage with the details of an item", () => {
    it("Should show how an item looks when it is first told by its sale", () => {
        const { skins } = foldActivity([tradeEntry("listed", { details: CATALOG })]);

        expect(skins[0].details).toEqual(CATALOG);
    });

    it("Should keep how a sold item looks once it finishes", () => {
        const { finished } = foldActivity([tradeEntry("listed", { details: CATALOG }), tradeEntry("credited")]);

        expect(finished[0].details).toEqual(CATALOG);
    });

    it("Should show how an item looks when the page only sees it finish", () => {
        const { finished } = foldActivity([tradeEntry("credited", { details: CATALOG })]);

        expect(finished[0].details).toEqual(CATALOG);
    });

    it("Should learn from later news only what wasn't known", () => {
        const { skins } = foldActivity([
            decidedEntry("approved", { details: LIVE }),
            bidPlacedEntry({ details: CATALOG }),
        ]);

        expect(skins[0].details).toEqual(BOTH);
    });

    it("Should prefer what the marketplace tells to what was known before", () => {
        const { skins } = foldActivity([
            bidPlacedEntry({ details: CATALOG }),
            decidedEntry("approved", { details: LIVE }),
        ]);

        expect(skins[0].details).toEqual(BOTH);
    });

    it("Should fill the gaps of an item when it finishes", () => {
        const { finished } = foldActivity([
            decidedEntry("approved", { details: LIVE }),
            auctionEndedEntry("lost", { details: CATALOG }),
        ]);

        expect(finished[0].details).toEqual(BOTH);
    });

    it("Should remember how an item looks when it is listed again", () => {
        const { skins } = foldActivity([
            tradeEntry("listing_cancelled", { details: LIVE }),
            tradeEntry("listed", { at: NOW + SECOND, details: CATALOG }),
        ]);

        expect(skins[0].details).toEqual(BOTH);
    });
});
