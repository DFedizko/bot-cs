import { describe, expect, it } from "bun:test";
import { screen, waitFor, within } from "@testing-library/react";
import {
    auctionEndedEntry,
    bidPlacedEntry,
    bidRefusedEntry,
    decidedEntry,
    highestBidEntry,
    tradeEntry,
} from "@/features/auctions/__builders__/activity-entries.builder";
import { MINUTE, NOW, SECOND } from "@/features/auctions/__builders__/auction-times";
import { FakeEventSource } from "@/features/auctions/__fakes__/fake-event-source";
import { MOMENT_MS } from "@/features/auctions/model/live/moment-ms";
import { MOTION_DURATIONS } from "@/features/auctions/model/live/motion-durations";
import { cardNames, cardOf, renderAuctions } from "./__builders__/render-auctions";

const VULCAN = "AK-47 | Vulcan";
const QUIET = "Nothing to bid on right now";
const matched = decidedEntry("approved");
const leading = highestBidEntry("leading", { highestBidCents: 19_240 });

const matchMany = (count: number) =>
    Array.from({ length: count }, (_none, index) =>
        decidedEntry("approved", {
            itemId: String(index + 1),
            itemName: `AWP | Sample ${index + 1} (Field-Tested)`,
            at: NOW + index,
        }),
    );

const lose = (position: number) =>
    auctionEndedEntry("lost", { itemId: String(position), itemName: `AWP | Sample ${position} (Field-Tested)` });

const readTile = (name: string) => {
    const card = screen.getByRole("article", { name });
    return {
        hasDrawing: card.querySelector("[data-motion]") !== null,
        isFaded: card.querySelector("img.opacity-40") !== null,
        hasTag: within(card).queryByText("StatTrak™") !== null,
        hasPattern: within(card).queryByText("43%") !== null,
    };
};

const hasLargeCard = () => screen.queryByText("Why we bid") !== null;

describe("AuctionsPage", () => {
    it("Should say it's connecting until the bot answers", async () => {
        await renderAuctions();

        expect(cardNames()).toEqual(["Connecting to live auctions"]);
        expect(screen.getByText("Connecting")).toBeVisible();
    });

    it("Should say there's nothing to bid on, and what is being watched", async () => {
        const { present } = await renderAuctions();

        present({ quiet: { lastMatchAt: NOW - 12 * MINUTE, checkedItems: 1_284, checkedSince: NOW } });

        expect(cardOf(QUIET).getByText("12 min ago")).toBeVisible();
        expect(cardOf(QUIET).getByText("1,284")).toBeVisible();
        await waitFor(() => expect(cardOf(QUIET).getByText(/against your \d+ active wanted items/)).toBeVisible());
    });

    it("Should follow a skin from the match to the bid that leads", async () => {
        const { present, tell } = await renderAuctions();
        present();

        tell(matched);
        expect(cardOf(VULCAN).getAllByText("Match found").length).toBeGreaterThan(0);
        tell(bidPlacedEntry());
        tell(leading);

        expect(cardOf(VULCAN).getByText("Leading")).toBeVisible();
        expect(cardOf(VULCAN).getByText("highest bid, ours")).toBeVisible();
        expect(cardOf(VULCAN).getByText("15.67")).toBeVisible();
        expect(screen.getByText("leading 1")).toBeVisible();
    });

    it("Should show the outbid and our answer side by side, one after the other", async () => {
        const { present, tell, advance } = await renderAuctions();
        present();
        tell(matched, bidPlacedEntry(), leading);

        tell(highestBidEntry("outbid"), bidPlacedEntry({ priceCents: 18_270, isCounterBid: true }));
        expect(cardOf(VULCAN).getByText("Another bidder:", { exact: false })).toHaveTextContent("179.10");
        expect(cardOf(VULCAN).queryByText("Us:", { exact: false })).toBeNull();
        advance(SECOND);

        expect(cardOf(VULCAN).getByText("Us:", { exact: false })).toHaveTextContent("182.70");
        expect(cardOf(VULCAN).getAllByText("Counter bid").length).toBeGreaterThan(0);
    });

    it("Should celebrate a win for a moment, then move the skin to what is being received", async () => {
        const { present, tell, advance } = await renderAuctions();
        present();
        tell(matched, leading);

        tell(auctionEndedEntry("won"), tradeEntry("awaiting_offer"));
        expect(cardOf(VULCAN).getByText("Won")).toBeVisible();
        expect(cardOf(VULCAN).getByText("182.70")).toBeVisible();
        advance(MOMENT_MS);

        const receiving = within(screen.getByRole("list", { name: "Receiving and selling" }));
        expect(receiving.getByRole("article", { name: VULCAN })).toHaveTextContent("Waiting");
        expect(cardNames()).toContain(QUIET);
        expect(screen.getByText("Today: 1 won", { exact: false })).toBeVisible();
    });

    it("Should use the large card up to 3 auctions, the small one from 4, and go back", async () => {
        const { present, tell, advance } = await renderAuctions();
        present();

        tell(...matchMany(3));
        const withThree = hasLargeCard();
        tell(matchMany(4)[3]);
        const withFour = hasLargeCard();
        tell(lose(2));
        advance(MOMENT_MS + 2 * SECOND);

        expect([withThree, withFour, hasLargeCard()]).toEqual([true, false, true]);
        expect(cardNames()).toEqual(["AWP | Sample 1", "AWP | Sample 3", "AWP | Sample 4"]);
    });

    it("Should keep every card in its place while states change", async () => {
        const { present, tell } = await renderAuctions();
        present();
        tell(...matchMany(5));

        tell(lose(2), highestBidEntry("outbid", { itemId: "4", itemName: null, at: NOW + SECOND }));

        expect(cardNames()).toEqual([1, 2, 3, 4, 5].map((position) => `AWP | Sample ${position}`));
    });

    it("Should announce politely what matters and nothing else", async () => {
        const { present, tell } = await renderAuctions();
        present();
        tell(matched);
        expect(screen.getByRole("status")).toBeEmptyDOMElement();

        tell(bidRefusedEntry());

        expect(screen.getByRole("status")).toHaveTextContent(
            "Bid refused on StatTrak™ AK-47 | Vulcan: balance too low",
        );
        expect(screen.getByRole("log")).toHaveAttribute("aria-live", "off");
    });

    it("Should count down with the bot's time and stop at zero", async () => {
        const { present, tell, advance } = await renderAuctions();
        present();
        tell({ ...matched, endsAt: NOW + 20 * SECOND });

        advance(8 * SECOND);
        const during = cardOf(VULCAN).getByRole("timer").textContent;
        advance(16 * SECOND);

        expect(during).toBe("0:12left of 0:20");
        expect(cardOf(VULCAN).getByRole("timer")).toHaveTextContent("0:00");
    });

    it("Should correct the countdown when a heartbeat tells another time", async () => {
        const { present, tell, advance, latestSource } = await renderAuctions();
        present();
        tell(matched);

        latestSource().send({ name: "heartbeat", data: { now: NOW + 90 * SECOND } });
        advance(1.5 * SECOND);

        expect(cardOf(VULCAN).getByRole("timer")).toHaveTextContent("0:29");
    });

    it("Should climb the ladder for a new bid only, not for other news of the skin", async () => {
        const { present, tell, advance } = await renderAuctions();
        const lastStep = () => cardOf(VULCAN).getByRole("list", { name: "Latest bids" }).lastElementChild;
        present();
        tell(matched);
        advance(10 * SECOND);

        tell(bidPlacedEntry({ at: NOW + 10 * SECOND }));
        expect(lastStep()?.querySelector(".ladder-climb")).not.toBeNull();
        advance(10 * SECOND);
        tell(bidRefusedEntry({ at: NOW + 20 * SECOND }));

        expect(cardOf(VULCAN).getAllByText("Bid refused").length).toBeGreaterThan(0);
        expect(lastStep()?.querySelector(".ladder-climb")).toBeNull();
    });

    it("Should cover a small card's picture only while its motion plays", async () => {
        const { present, tell, advance } = await renderAuctions();
        present();
        tell(...matchMany(1), {
            ...matched,
            details: { ...matched.details, bluePercentage: 43 } as typeof matched.details,
        });
        advance(MOMENT_MS);

        tell(highestBidEntry("outbid", { at: NOW + MOMENT_MS }));
        const during = readTile(VULCAN);
        advance(MOTION_DURATIONS.outbid);

        expect(during).toEqual({ hasDrawing: true, isFaded: true, hasTag: false, hasPattern: false });
        expect(readTile(VULCAN)).toEqual({ hasDrawing: false, isFaded: false, hasTag: true, hasPattern: true });
        expect(cardOf(VULCAN).getByText("Outbid")).toBeVisible();
    });

    it("Should keep the picture of a small card whose motion doesn't play", async () => {
        const { present, tell } = await renderAuctions();
        present();

        tell(
            matched,
            ...matchMany(3),
            auctionEndedEntry("won", { itemId: "3", itemName: "AWP | Sample 3 (Field-Tested)" }),
        );

        expect(readTile(VULCAN)).toMatchObject({ hasDrawing: false, isFaded: false, hasTag: true });
    });

    it("Should let a small card finish the outbid before it plays our quick answer", async () => {
        const { present, tell, advance } = await renderAuctions();
        const readDrawing = () => screen.getByRole("article", { name: VULCAN }).querySelector("[data-motion]");
        present();
        tell(...matchMany(1), matched);
        advance(MOMENT_MS);

        tell(highestBidEntry("outbid", { at: NOW + MOMENT_MS }));
        const outbidDrawing = readDrawing();
        tell(bidPlacedEntry({ at: NOW + MOMENT_MS, priceCents: 18_270, isCounterBid: true }));
        const whileAnswered = readDrawing();
        advance(MOTION_DURATIONS.outbid);
        const counterDrawing = readDrawing();
        advance(MOTION_DURATIONS.counter_bid);

        expect(outbidDrawing).not.toBeNull();
        expect(whileAnswered).toBe(outbidDrawing);
        expect(counterDrawing).not.toBeNull();
        expect(counterDrawing).not.toBe(outbidDrawing);
        expect(readDrawing()).toBeNull();
    });

    it("Should keep the picture of a lost skin faded once its motion ends", async () => {
        const { present, tell, advance } = await renderAuctions();
        present();
        tell(...matchMany(4));
        advance(MOMENT_MS);

        tell({ ...lose(4), at: NOW + MOMENT_MS });
        advance(MOTION_DURATIONS.lost);

        expect(readTile("AWP | Sample 4")).toMatchObject({ hasDrawing: false, isFaded: true });
    });

    it("Should say in words every detail the bot doesn't know", async () => {
        const { present, tell } = await renderAuctions();
        present();

        tell(decidedEntry("approved", { details: null, seller: null, recommendedPriceCents: null, endsAt: null }));

        const card = cardOf(VULCAN);
        const words = ["Rarity not given", "Wear not given", "No float given"];
        words.forEach((word) => expect(card.getByText(word)).toBeVisible());
        expect(card.getAllByText("Not given")).toHaveLength(2);
        expect(card.getByText("end not given")).toBeVisible();
        expect(card.queryByRole("list", { name: "Stickers" })).toBeNull();
        expect(card.queryByText("Fade")).toBeNull();
    });

    it("Should not call a sticker clean when its wear isn't known", async () => {
        const { present, tell } = await renderAuctions();
        present();
        const stickers = [{ name: "Sample Comet", imageUrl: null, wear: null }];

        tell({ ...matched, details: { ...matched.details, stickers } as typeof matched.details });

        expect(screen.getByText("Sample Comet").nextSibling).toHaveTextContent("Wear not given");
    });

    it("Should close the stream when the person leaves the page", async () => {
        const { present, sources, router } = await renderAuctions();
        present();

        await router.navigate({ to: "/accounts/$accountId/trades", params: { accountId: "9000003" } });

        await waitFor(() => expect(sources[0].readyState).toBe(FakeEventSource.CLOSED));
    });
});
