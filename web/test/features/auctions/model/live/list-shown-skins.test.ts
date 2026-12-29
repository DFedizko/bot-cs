import { describe, expect, it } from "bun:test";
import {
    ITEM_ID,
    auctionEndedEntry,
    decidedEntry,
    tradeEntry,
} from "@/features/auctions/__builders__/activity-entries.builder";
import { entryMessages, stateMessage } from "@/features/auctions/__builders__/activity-messages.builder";
import { NOW, SECOND } from "@/features/auctions/__builders__/auction-times";
import { applyLiveMessages } from "@/features/auctions/model/live/apply-live-messages";
import { listShownSkins } from "@/features/auctions/model/live/list-shown-skins";
import { MOMENT_MS } from "@/features/auctions/model/live/moment-ms";
import { NEW_LIVE_PAGE } from "@/features/auctions/model/live/new-live-page";
import { settleMoments } from "@/features/auctions/model/live/settle-moments";

const SECOND_ID = "700000002";
const matches = [
    decidedEntry("approved"),
    decidedEntry("approved", { itemId: SECOND_ID, at: NOW + SECOND }),
    decidedEntry("approved", { itemId: "700000003", at: NOW + 2 * SECOND }),
];
const LATER = NOW + 3 * SECOND;

const show = (...entries: Parameters<typeof entryMessages>) =>
    applyLiveMessages(NEW_LIVE_PAGE, [stateMessage(), ...entryMessages(...matches, ...entries)], LATER);

const idsOf = (skins: ReturnType<typeof listShownSkins>["auctions"]) => skins.map(({ skin }) => skin.itemId);

describe("listShownSkins", () => {
    it("Should show nothing before the present state arrives", () => {
        const shown = listShownSkins(NEW_LIVE_PAGE);

        expect(shown).toEqual({ auctions: [], trades: [] });
    });

    it("Should keep an ended auction in its place for a moment, then let it go", () => {
        const page = show(auctionEndedEntry("lost", { itemId: SECOND_ID, at: LATER }));

        const during = listShownSkins(page);
        const after = listShownSkins(settleMoments(page, LATER + MOMENT_MS));

        expect(idsOf(during.auctions)).toEqual([ITEM_ID, SECOND_ID, "700000003"]);
        expect(during.auctions[1].skin.step).toBe("lost");
        expect(idsOf(after.auctions)).toEqual([ITEM_ID, "700000003"]);
    });

    it("Should keep a won skin among the auctions for a moment, then among the trades", () => {
        const page = show(auctionEndedEntry("won", { at: LATER }), tradeEntry("offer_accepted", { at: LATER }));

        const during = listShownSkins(page);
        const after = listShownSkins(settleMoments(page, LATER + MOMENT_MS));

        expect(during.auctions[0].skin).toMatchObject({ itemId: ITEM_ID, step: "won" });
        expect(during.trades).toEqual([]);
        expect(after.trades[0].skin).toMatchObject({ itemId: ITEM_ID, step: "offer_accepted" });
    });

    it("Should celebrate a win although the wait for the offer follows at once", () => {
        const page = show(auctionEndedEntry("won", { at: LATER }), tradeEntry("awaiting_offer", { at: LATER }));

        const { auctions } = listShownSkins(page);

        expect(auctions[0]).toMatchObject({ skin: { itemId: ITEM_ID, step: "won" }, moment: { action: "won" } });
    });
});
