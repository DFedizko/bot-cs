import { describe, expect, it } from "bun:test";
import { act, screen } from "@testing-library/react";
import { decidedEntry } from "@/features/auctions/__builders__/activity-entries.builder";
import { SECOND } from "@/features/auctions/__builders__/auction-times";
import { cardNames, renderAuctions } from "./__builders__/render-auctions";
import {
    PAUSED as PAUSED_BIDDING,
    pausedNotice,
    renderPausableAuctions,
} from "./__builders__/render-pausable-auctions";

const QUIET = "Nothing to bid on right now";
const PAUSED_TITLE = "No new bids while paused";
const CONNECTING = "Connecting to live auctions";
const LOST_BOT = "This page lost the bot";
const MOVING_MEDIA = "(min-width: 961px) and (prefers-reduced-motion: no-preference)";

const readPicture = (name: string) => {
    const panel = screen.getByRole("article", { name });
    return {
        hasStill: panel.querySelector("img + video") !== null,
        movesWhen: panel.querySelector("video source")?.getAttribute("media") ?? null,
    };
};

describe("AuctionsPage with nothing to bid on", () => {
    it("Should show the animation of the sign-in page, still where motion or space is short", async () => {
        const { present } = await renderAuctions();

        present();

        expect(readPicture(QUIET)).toEqual({ hasStill: true, movesWhen: MOVING_MEDIA });
    });

    it("Should show the same picture while it connects", async () => {
        await renderAuctions();

        expect(readPicture(CONNECTING)).toEqual({ hasStill: true, movesWhen: MOVING_MEDIA });
    });

    it("Should show the same picture while bidding is paused", async () => {
        await renderPausableAuctions(PAUSED_BIDDING);

        await pausedNotice();

        expect(readPicture(PAUSED_TITLE)).toEqual({ hasStill: true, movesWhen: MOVING_MEDIA });
    });

    it("Should take the animation off the page when an auction starts", async () => {
        const { present, tell } = await renderAuctions();
        present();

        tell(decidedEntry("approved"));

        expect(document.querySelector("video")).toBeNull();
    });

    it("Should show no animation once the bot is lost", async () => {
        const { present, latestSource, advance } = await renderAuctions();
        present();

        act(() => latestSource().cut());
        advance(11 * SECOND);

        expect(cardNames()).toEqual([LOST_BOT]);
        expect(document.querySelector("video")).toBeNull();
    });
});
