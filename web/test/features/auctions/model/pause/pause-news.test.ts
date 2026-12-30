import { describe, expect, it } from "bun:test";
import { pauseEntry } from "@/features/auctions/__builders__/activity-entries.builder";
import { entryMessages, stateMessage } from "@/features/auctions/__builders__/activity-messages.builder";
import { MINUTE, NOW } from "@/features/auctions/__builders__/auction-times";
import { foldActivity } from "@/features/auctions/__builders__/fold-activity";
import { applyLiveMessages } from "@/features/auctions/model/live/apply-live-messages";
import { NEW_LIVE_PAGE } from "@/features/auctions/model/live/new-live-page";

const PAUSED = { paused: true, since: NOW - MINUTE };
const RUNNING = { paused: false, since: null };
const PAUSED_NEWS = "Bidding paused. Deliveries and sales continue";

describe("Pause news", () => {
    it("Should start from what the bot says at first", () => {
        const { bidding } = foldActivity([], { bidding: PAUSED });

        expect(bidding).toEqual(PAUSED);
    });

    it("Should know since when bidding is paused", () => {
        const { bidding } = foldActivity([pauseEntry("bidding_paused", { at: NOW })]);

        expect(bidding).toEqual({ paused: true, since: NOW });
    });

    it("Should know bidding was resumed", () => {
        const { bidding } = foldActivity([pauseEntry("bidding_resumed")], { bidding: PAUSED });

        expect(bidding).toEqual(RUNNING);
    });

    it.each([
        ["paused", RUNNING, "bidding_paused", PAUSED_NEWS],
        ["resumed", PAUSED, "bidding_resumed", "Bidding resumed"],
    ] as const)("Should announce that bidding was %s", (_change, bidding, kind, words) => {
        const opened = applyLiveMessages(NEW_LIVE_PAGE, [stateMessage({ bidding })], NOW);

        const { news } = applyLiveMessages(opened, entryMessages(pauseEntry(kind)), NOW);

        expect(news).toBe(words);
    });

    it("Should announce a pause made while the page was away", () => {
        const opened = applyLiveMessages(NEW_LIVE_PAGE, [stateMessage()], NOW);

        const { news } = applyLiveMessages(opened, [stateMessage({ bidding: PAUSED })], NOW);

        expect(news).toBe(PAUSED_NEWS);
    });

    it("Should announce nothing when the page opens on a pause", () => {
        const { news } = applyLiveMessages(NEW_LIVE_PAGE, [stateMessage({ bidding: PAUSED })], NOW);

        expect(news).toBe("");
    });
});
