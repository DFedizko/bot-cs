import { describe, expect, it } from "bun:test";
import {
    ITEM_ID,
    MAX_CENTS,
    OPENING_CENTS,
    auctionEndedEntry,
    bidPlacedEntry,
    bidRefusedEntry,
    connectionEntry,
    decidedEntry,
    highestBidEntry,
    seenEntry,
} from "@/features/auctions/__builders__/activity-entries.builder";
import { entryMessages, stateMessage } from "@/features/auctions/__builders__/activity-messages.builder";
import { MINUTE, NOW, SECOND } from "@/features/auctions/__builders__/auction-times";
import { foldActivity } from "@/features/auctions/__builders__/fold-activity";
import { applyActivityMessage } from "@/features/auctions/model/activity/apply-activity-message";

const OTHER_ID = "700000002";
const OUR_BID = 17_460;
const RIVAL_BID = 17_910;

describe("applyActivityMessage", () => {
    it("Should wait for the present state before applying entries", () => {
        const [match] = entryMessages(decidedEntry("approved"));

        const state = applyActivityMessage(null, match);

        expect(state).toBeNull();
    });

    it("Should open a card for a matched item", () => {
        const { skins, quiet } = foldActivity([decidedEntry("approved")]);

        expect(skins).toHaveLength(1);
        expect(skins[0]).toMatchObject({
            itemId: ITEM_ID,
            stage: "bidding",
            step: "approved",
            openingPriceCents: OPENING_CENTS,
            maxCents: MAX_CENTS,
            endsAt: NOW + 2 * MINUTE,
        });
        expect(quiet).toMatchObject({ lastMatchAt: NOW, checkedItems: 1 });
    });

    it("Should only count an item that isn't bid on", () => {
        const { skins, quiet } = foldActivity([decidedEntry("rejected"), decidedEntry("skipped"), seenEntry()]);

        expect(skins).toEqual([]);
        expect(quiet).toMatchObject({ lastMatchAt: null, checkedItems: 6 });
    });

    it("Should change only the card the entry is about", () => {
        const matched = foldActivity([decidedEntry("approved"), decidedEntry("approved", { itemId: OTHER_ID })]);
        const [, , bid] = entryMessages(seenEntry(), seenEntry(), bidPlacedEntry());

        const next = applyActivityMessage(matched, bid);

        expect(next?.skins[0]).toMatchObject({ step: "bid_placed", highestBid: { priceCents: OUR_BID, by: "us" } });
        expect(next?.skins[1]).toBe(matched.skins[1]);
    });

    it("Should climb the ladder of bids, ours and theirs", () => {
        const { skins } = foldActivity([
            decidedEntry("approved"),
            bidPlacedEntry(),
            highestBidEntry("leading", { highestBidCents: OUR_BID, numberOfBids: 2 }),
            highestBidEntry("outbid", { highestBidCents: RIVAL_BID, numberOfBids: 3, at: NOW + SECOND }),
        ]);

        expect(skins[0]).toMatchObject({
            step: "outbid",
            respondedInMs: 184,
            ladder: {
                bids: [
                    { priceCents: OUR_BID, by: "us" },
                    { priceCents: RIVAL_BID, by: "other" },
                ],
                total: 3,
                ours: 1,
            },
        });
    });

    it("Should keep the later end when an auction is extended", () => {
        const { skins } = foldActivity([
            decidedEntry("approved"),
            highestBidEntry("outbid", { endsAt: NOW + 3 * MINUTE }),
            bidPlacedEntry({ endsAt: null }),
        ]);

        expect(skins[0].endsAt).toBe(NOW + 3 * MINUTE);
    });

    it("Should say who leads when our own bid is told late", () => {
        const { skins } = foldActivity([
            decidedEntry("approved"),
            highestBidEntry("outbid", { highestBidCents: RIVAL_BID }),
            bidPlacedEntry(),
        ]);

        expect(skins[0].step).toBe("outbid");
    });

    it("Should keep why a bid was refused until the next bid", () => {
        const refused = foldActivity([decidedEntry("approved"), bidRefusedEntry()]);
        const retried = foldActivity([decidedEntry("approved"), bidRefusedEntry(), bidPlacedEntry()]);

        expect(refused.skins[0].refusal).toEqual({
            reason: "low_balance",
            priceCents: OUR_BID,
            availableCents: 9_000,
        });
        expect(retried.skins[0].refusal).toBeNull();
    });

    it("Should move a lost skin to the finished ones, with its name and picture", () => {
        const { skins, finished, today } = foldActivity([
            decidedEntry("approved"),
            auctionEndedEntry("lost", { itemName: null }),
        ]);

        expect(skins).toEqual([]);
        expect(finished).toEqual([
            {
                itemId: ITEM_ID,
                itemName: "StatTrak™ AK-47 | Vulcan (Field-Tested)",
                imageUrl: "https://images.test/vulcan.png",
                result: "lost",
                priceCents: 18_270,
                profitCents: null,
                endedAt: NOW,
            },
        ]);
        expect(today).toMatchObject({ lost: 1 });
    });

    it("Should not bring back a card with news older than its end", () => {
        const { skins, finished } = foldActivity([
            decidedEntry("approved"),
            auctionEndedEntry("left"),
            highestBidEntry("outbid", { at: NOW + SECOND }),
        ]);

        expect(skins).toEqual([]);
        expect(finished).toHaveLength(1);
    });

    it("Should drop the cards whose end was never told", () => {
        const { skins } = foldActivity([decidedEntry("approved"), seenEntry({ at: NOW + 13 * MINUTE })]);

        expect(skins).toEqual([]);
    });

    it("Should keep since when the marketplace is away through each try", () => {
        const { connection } = foldActivity([
            connectionEntry("offline", { attempt: 1 }),
            connectionEntry("offline", { attempt: 2, at: NOW + SECOND }),
        ]);

        expect(connection).toEqual({ isConnected: false, since: NOW, attempt: 2 });
    });

    it("Should ignore an entry it already applied", () => {
        const [seen] = entryMessages(seenEntry());
        const once = applyActivityMessage(applyActivityMessage(null, stateMessage()), seen);

        const twice = applyActivityMessage(once, seen);

        expect(twice).toBe(once);
    });

    it("Should leave the state alone on a heartbeat", () => {
        const state = foldActivity([]);

        const next = applyActivityMessage(state, { name: "heartbeat", now: NOW + MINUTE });

        expect(next).toBe(state);
    });

    it("Should replace everything with a new present state", () => {
        const live = foldActivity([decidedEntry("approved")]);

        const restarted = applyActivityMessage(live, stateMessage());

        expect(restarted?.skins).toEqual([]);
        expect(restarted?.lines).toEqual([]);
    });
});
