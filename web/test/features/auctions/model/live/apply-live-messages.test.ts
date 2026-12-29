import { describe, expect, it } from "bun:test";
import {
    ITEM_ID,
    auctionEndedEntry,
    bidPlacedEntry,
    bidRefusedEntry,
    connectionEntry,
    decidedEntry,
    highestBidEntry,
    tradeEntry,
} from "@/features/auctions/__builders__/activity-entries.builder";
import { entryMessages, stateMessage } from "@/features/auctions/__builders__/activity-messages.builder";
import { MINUTE, NOW } from "@/features/auctions/__builders__/auction-times";
import { foldActivity } from "@/features/auctions/__builders__/fold-activity";
import type { ActivityEntry } from "@/features/auctions/model/activity/activity-entry";
import { applyLiveMessages } from "@/features/auctions/model/live/apply-live-messages";
import { loseLink } from "@/features/auctions/model/live/lose-link";
import { MOTION_DURATIONS } from "@/features/auctions/model/live/motion-durations";
import { NEW_LIVE_PAGE } from "@/features/auctions/model/live/new-live-page";
import { settleMoments } from "@/features/auctions/model/live/settle-moments";

const OTHER_ID = "700000002";
const RIVAL_CENTS = 18_860;
const outbid = highestBidEntry("outbid", { highestBidCents: RIVAL_CENTS });
const counterBid = bidPlacedEntry({ priceCents: 19_240, isCounterBid: true });

const listen = (batches: Array<Array<ActivityEntry>>, now = NOW) => {
    const messages = entryMessages(...batches.flat());
    const sizes = batches.map((batch) => batch.length);
    const starts = sizes.map((_size, index) => sizes.slice(0, index).reduce((sum, size) => sum + size, 0));
    const opened = applyLiveMessages(NEW_LIVE_PAGE, [stateMessage()], now);
    return starts.reduce(
        (page, start, index) => applyLiveMessages(page, messages.slice(start, start + sizes[index]), now),
        opened,
    );
};

describe("applyLiveMessages", () => {
    it("Should play the motion of what just happened to a skin", () => {
        const { playing, moments } = listen([[decidedEntry("approved")]]);

        expect(playing).toMatchObject({ itemId: ITEM_ID, action: "match_found" });
        expect(moments).toMatchObject([{ itemId: ITEM_ID, action: "match_found" }]);
    });

    it("Should show nothing as new from a present state", () => {
        const { skins, finished } = foldActivity([decidedEntry("approved"), outbid]);

        const page = applyLiveMessages(NEW_LIVE_PAGE, [stateMessage({ skins, finished })], NOW);

        expect(page).toMatchObject({ playing: null, moments: [], news: "" });
    });

    it("Should neither replay nor announce old news told after a cut", () => {
        const page = listen([[decidedEntry("approved"), auctionEndedEntry("won")]], NOW + MINUTE);

        expect(page).toMatchObject({ playing: null, moments: [], news: "" });
        expect(page.activity?.skins[0].step).toBe("won");
    });

    it("Should play the most important of several things told at once", () => {
        const { playing, moments } = listen([
            [
                decidedEntry("approved"),
                bidRefusedEntry({ itemId: OTHER_ID }),
                auctionEndedEntry("won", { itemId: "700000003" }),
                highestBidEntry("outbid", { itemId: "700000004" }),
            ],
        ]);

        expect(playing).toMatchObject({ itemId: "700000003", action: "won" });
        expect(moments).toHaveLength(4);
    });

    it("Should let a motion finish unless something more important happens", () => {
        const kept = listen([[outbid], [decidedEntry("approved", { itemId: OTHER_ID })]]);
        const replaced = listen([[outbid], [auctionEndedEntry("won", { itemId: OTHER_ID })]]);

        expect(kept.playing).toMatchObject({ itemId: ITEM_ID, action: "outbid" });
        expect(replaced.playing).toMatchObject({ itemId: OTHER_ID, action: "won" });
    });

    it("Should show our answer after the bid that passed us, one motion after the other", () => {
        const answered = listen([
            [decidedEntry("approved"), bidPlacedEntry()],
            [outbid, counterBid],
        ]);
        const settled = settleMoments(answered, NOW + MOTION_DURATIONS.outbid);

        expect(answered.playing).toMatchObject({ action: "outbid" });
        expect(answered.moments).toMatchObject([
            { action: "counter_bid", passedBid: { priceCents: RIVAL_CENTS }, isWaitingItsTurn: true },
        ]);
        expect(settled.playing).toMatchObject({ action: "counter_bid" });
        expect(settled.moments[0].isWaitingItsTurn).toBe(false);
    });

    it("Should show our answer the same way when it arrives a moment later", () => {
        const answered = listen([[decidedEntry("approved"), bidPlacedEntry()], [outbid], [counterBid]]);

        expect(answered.playing).toMatchObject({ action: "outbid" });
        expect(answered.moments).toMatchObject([{ action: "counter_bid", isWaitingItsTurn: true }]);
    });

    it("Should keep the bid that passed ours when our earlier answer arrives after it", () => {
        const { moments, activity } = listen([
            [decidedEntry("approved"), highestBidEntry("outbid", { highestBidCents: 18_630 })],
            [bidPlacedEntry({ priceCents: 18_270, isCounterBid: true })],
        ]);

        expect(activity?.skins[0].step).toBe("outbid");
        expect(moments).toMatchObject([{ action: "outbid", priceCents: 18_630 }]);
    });

    it("Should neither show nor announce late news the skin has left behind", () => {
        const { moments, news } = listen([
            [decidedEntry("approved"), auctionEndedEntry("won")],
            [auctionEndedEntry("lost")],
        ]);

        expect(moments).toMatchObject([{ action: "won" }]);
        expect(news).toBe("Won StatTrak™ AK-47 | Vulcan for 182.70");
    });

    it("Should announce a marketplace already lost when the page opens", () => {
        const connection = { isConnected: false, since: NOW, attempt: 2 };

        const { news } = applyLiveMessages(NEW_LIVE_PAGE, [stateMessage({ connection })], NOW);

        expect(news).toBe("The bot lost the marketplace");
    });

    it("Should stay lost when the bot's state arrives after the link was cut", () => {
        const cut = loseLink(NEW_LIVE_PAGE, 1, NOW);

        const page = applyLiveMessages(cut, [stateMessage()], NOW);

        expect(page.link.status).toBe("lost");
    });

    it("Should count each announcement, so the same words are read again", () => {
        const refused = bidRefusedEntry();

        const page = listen([[decidedEntry("approved"), refused], [{ ...refused, at: refused.at + 1 }]]);

        expect(page).toMatchObject({ newsCount: 2, news: "Bid refused on StatTrak™ AK-47 | Vulcan: balance too low" });
    });

    it("Should announce wins, losses, refusals and the marketplace's connection only", () => {
        const { news } = listen([
            [
                decidedEntry("approved"),
                outbid,
                bidRefusedEntry(),
                auctionEndedEntry("won"),
                auctionEndedEntry("lost", { itemId: OTHER_ID }),
                connectionEntry("offline"),
            ],
        ]);

        expect(news).toBe(
            "Bid refused on StatTrak™ AK-47 | Vulcan: balance too low. Won StatTrak™ AK-47 | Vulcan for 182.70. Lost StatTrak™ AK-47 | Vulcan. The bot lost the marketplace",
        );
    });

    it("Should keep the last view of a skin whose auction ended", () => {
        const { moments, activity } = listen([[decidedEntry("approved"), auctionEndedEntry("lost")]]);

        expect(activity?.skins).toEqual([]);
        expect(moments[0].skin).toMatchObject({ itemId: ITEM_ID, step: "lost", priceCents: 18_270 });
    });

    it("Should give the page back untouched when nothing changed", () => {
        const page = listen([[decidedEntry("approved")]]);

        const next = applyLiveMessages(page, [{ name: "heartbeat", now: NOW }], NOW);

        expect(next).toBe(page);
    });

    it("Should show a sale's steps as moments too", () => {
        const { moments } = listen([[tradeEntry("listed"), tradeEntry("held", { itemId: OTHER_ID })]]);

        expect(moments.map(({ action }) => action)).toEqual(["listed", "money_held"]);
    });
});
