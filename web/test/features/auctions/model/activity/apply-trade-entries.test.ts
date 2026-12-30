import { describe, expect, it } from "bun:test";
import {
    ITEM_ID,
    auctionEndedEntry,
    bidPlacedEntry,
    decidedEntry,
    highestBidEntry,
    seenEntry,
    tradeEntry,
} from "@/features/auctions/__builders__/activity-entries.builder";
import { MINUTE, NOW, SECOND } from "@/features/auctions/__builders__/auction-times";
import { foldActivity } from "@/features/auctions/__builders__/fold-activity";
import { LINES_LIMIT } from "@/features/auctions/model/activity/lines-limit";

const PAID = 18_270;
const BURST = 700;
const won = [decidedEntry("approved"), bidPlacedEntry({ priceCents: PAID }), auctionEndedEntry("won")];

describe("applyActivityMessage with trades", () => {
    it("Should keep the card of a won skin until it is received", () => {
        const waiting = foldActivity([...won, tradeEntry("awaiting_offer", { until: NOW + 30 * MINUTE })]);
        const received = foldActivity([...won, tradeEntry("awaiting_offer"), tradeEntry("received")]);

        expect(waiting.skins[0]).toMatchObject({
            stage: "receiving",
            step: "awaiting_offer",
            priceCents: PAID,
            until: NOW + 30 * MINUTE,
        });
        expect(received.skins).toEqual([]);
        expect(received.finished[0]).toMatchObject({ itemId: ITEM_ID, result: "received", priceCents: PAID });
    });

    it("Should count a won skin once, however many steps follow", () => {
        const { today } = foldActivity([...won, tradeEntry("awaiting_offer"), tradeEntry("received")]);

        expect(today).toMatchObject({ won: 1, sold: 0 });
    });

    it("Should not count again a skin that was won before the page opened", () => {
        const before = foldActivity(won);

        const after = foldActivity([tradeEntry("awaiting_offer")], { skins: before.skins, today: before.today });

        expect(after.today.won).toBe(1);
    });

    it("Should count as won a skin first told as lost", () => {
        const { today } = foldActivity([
            decidedEntry("approved"),
            auctionEndedEntry("lost"),
            auctionEndedEntry("won", { at: NOW + SECOND }),
        ]);

        expect(today).toMatchObject({ won: 1, lost: 0 });
    });

    it("Should follow a sale until its coins are credited", () => {
        const { skins, finished, today } = foldActivity([
            tradeEntry("listed", { priceCents: 20_000 }),
            tradeEntry("buyer_found"),
            tradeEntry("sale_offer_sent"),
            tradeEntry("credited"),
        ]);

        expect(skins).toEqual([]);
        expect(finished[0]).toMatchObject({ result: "credited", priceCents: 20_000, profitCents: null });
        expect(today.sold).toBe(1);
    });

    it("Should go back to an earlier step of a sale only with newer news", () => {
        const sent = [tradeEntry("buyer_found"), tradeEntry("sale_offer_sent")];

        const same = foldActivity([...sent, tradeEntry("sale_offer_cancelled")]);
        const later = foldActivity([...sent, tradeEntry("sale_offer_cancelled", { at: NOW + SECOND })]);

        expect(same.skins[0].step).toBe("sale_offer_sent");
        expect(later.skins[0].step).toBe("sale_offer_cancelled");
    });

    it("Should build from entries the very state the bot sends as the present", () => {
        const entries = [...won, decidedEntry("approved", { itemId: "700000009" }), highestBidEntry("outbid")];
        const live = foldActivity(entries);
        const { lines, startedAt, outcomes: _outcomes, ...present } = live;

        const reloaded = foldActivity([], { ...present, startedAt, entries: lines });

        expect({ ...reloaded, outcomes: null }).toEqual({ ...live, outcomes: null });
    });

    it("Should keep a fixed number of lines", () => {
        const { lines } = foldActivity(Array.from({ length: BURST }, () => seenEntry()));

        expect(lines).toHaveLength(LINES_LIMIT);
        expect(lines.at(-1)?.id).toBe(`run-${BURST}`);
    });
});
