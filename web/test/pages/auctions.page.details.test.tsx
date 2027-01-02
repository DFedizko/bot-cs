import { describe, expect, it } from "bun:test";
import { screen, within } from "@testing-library/react";
import { auctionEndedEntry, decidedEntry, tradeEntry } from "@/features/auctions/__builders__/activity-entries.builder";
import { foldActivity } from "@/features/auctions/__builders__/fold-activity";
import { itemDetailsBuilder } from "@/features/auctions/__builders__/item-details.builder";
import { cardOf, renderAuctions } from "./__builders__/render-auctions";

const ASIIMOV = "AWP | Sample Orbit";
const CASE = "Sample Case";
const KNIFE = "★ Karambit";
const IMAGE = "https://images.test/orbit.png";
const FLOAT = 0.2531234;
const LOOKS = itemDetailsBuilder({ imageUrl: IMAGE, rarity: "Covert", wearName: "Field-Tested", wearFloat: FLOAT });
const orbit = { itemId: "800000001", itemName: `${ASIIMOV} (Field-Tested)`, details: LOOKS };
const sampleCase = {
    itemId: "800000002",
    itemName: CASE,
    details: itemDetailsBuilder({ imageUrl: "https://images.test/case.png", rarity: "Base Grade" }),
};
const WEAR_WORDS = [/wear not given/i, /no float given/i];

const pictureOf = (item: HTMLElement) => item.querySelector("img")?.getAttribute("src") ?? null;
const finishedItem = () => within(screen.getByRole("list", { name: "Just finished" })).getByRole("listitem");

describe("AuctionsPage with the details of each item", () => {
    it("Should show the picture, rarity, wear and float of an item that was recalled", async () => {
        const { present } = await renderAuctions();

        present({ skins: foldActivity([tradeEntry("listed", orbit)]).skins });

        const card = cardOf(ASIIMOV);
        ["Covert", "Field-Tested", "0.2531234"].forEach((words) => expect(card.getByText(words)).toBeVisible());
        expect(pictureOf(screen.getByRole("article", { name: ASIIMOV }))).toBe(IMAGE);
        expect(card.queryByText("No picture")).toBeNull();
    });

    it("Should show at once the picture of an item first told by its sale", async () => {
        const { present, tell, advance } = await renderAuctions();
        present();

        tell(tradeEntry("listed", orbit));
        advance(10_000);

        expect(pictureOf(screen.getByRole("article", { name: ASIIMOV }))).toBe(IMAGE);
    });

    it("Should show the picture, rarity and wear of a finished item", async () => {
        const { present, tell } = await renderAuctions();
        present();

        tell(tradeEntry("credited", orbit));

        const item = finishedItem();
        expect(pictureOf(item)).toBe(IMAGE);
        expect(within(item).getByText("Covert, Field-Tested")).toBeVisible();
    });

    it("Should say nothing of the looks of a finished item nobody knows", async () => {
        const { present, tell } = await renderAuctions();
        present();

        tell(tradeEntry("credited", { ...orbit, details: null }));

        expect(within(finishedItem()).queryByText(/covert|field-tested|not given/i)).toBeNull();
    });

    it("Should say nothing of the wear of a case on its card", async () => {
        const { present, tell } = await renderAuctions();
        present();

        tell(tradeEntry("listed", sampleCase));

        WEAR_WORDS.forEach((words) => expect(cardOf(CASE).queryByText(words)).toBeNull());
        expect(cardOf(CASE).getByText("Base Grade")).toBeVisible();
    });

    it("Should show only the float of a knife whose name has no wear", async () => {
        const { present, tell } = await renderAuctions();
        present();

        tell(
            tradeEntry("listed", { ...sampleCase, itemName: KNIFE, details: itemDetailsBuilder({ wearFloat: FLOAT }) }),
        );

        expect(cardOf(KNIFE).getByText("0.2531234")).toBeVisible();
        expect(cardOf(KNIFE).queryByText("Wear not given")).toBeNull();
    });

    it("Should show only the float of a won knife whose name has no wear", async () => {
        const { present, tell } = await renderAuctions();
        present();
        const knife = { ...sampleCase, itemName: KNIFE, details: itemDetailsBuilder({ wearFloat: FLOAT }) };

        tell(decidedEntry("approved", knife), auctionEndedEntry("won", knife));

        expect(cardOf(KNIFE).getByText("0.2531234")).toBeVisible();
    });

    it("Should say nothing of the wear of a case while it bids on it and wins it", async () => {
        const { present, tell } = await renderAuctions();
        present();

        tell(decidedEntry("approved", sampleCase));
        const wordsWhileBidding = WEAR_WORDS.map((words) => cardOf(CASE).queryByText(words));
        tell(auctionEndedEntry("won", sampleCase));
        const wordsOnceWon = WEAR_WORDS.map((words) => cardOf(CASE).queryByText(words));

        expect([...wordsWhileBidding, ...wordsOnceWon]).toEqual([null, null, null, null]);
    });
});
