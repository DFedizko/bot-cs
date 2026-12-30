import { describe, expect, it } from "bun:test";
import { act, screen, waitFor } from "@testing-library/react";
import { mswServer } from "@/__setup__/msw-server";
import {
    auctionEndedEntry,
    connectionEntry,
    decidedEntry,
} from "@/features/auctions/__builders__/activity-entries.builder";
import { changePauseFailureMock } from "@/features/auctions/__mocks__/change-pause-failure.mock";
import { readPauseFailureMock } from "@/features/auctions/__mocks__/read-pause-failure.mock";
import { slowPauseMock } from "@/features/auctions/__mocks__/slow-pause.mock";
import { renderAuctions } from "./__builders__/render-auctions";
import {
    PAUSED,
    PAUSED_AT,
    pauseButton,
    pausedNotice,
    renderPausableAuctions,
    resumeButton,
} from "./__builders__/render-pausable-auctions";

const SECOND_ITEM = { itemId: "700000002", itemName: "AWP | Sample (Field-Tested)" };
const isPauseShown = () => screen.queryByRole("region", { name: "Bidding paused" }) !== null;

describe("AuctionsPage pause", () => {
    it("Should pause bidding and say since when, and that deliveries and sales go on", async () => {
        const { user, isPausedInBot } = await renderPausableAuctions();

        await user.click(await pauseButton());

        expect(await pausedNotice()).toHaveTextContent("Bidding paused since 14:32");
        expect(await pausedNotice()).toHaveTextContent("Deliveries and sales continue.");
        expect(await resumeButton()).toBeEnabled();
        expect(isPausedInBot()).toBe(true);
    });

    it("Should resume bidding", async () => {
        const { user, isPausedInBot } = await renderPausableAuctions(PAUSED);

        await user.click(await resumeButton());

        expect(await pauseButton()).toBeEnabled();
        expect(isPauseShown()).toBe(false);
        expect(isPausedInBot()).toBe(false);
    });

    it("Should show the pause, and free the button, only once the bot confirms", async () => {
        const { user, pauses } = await renderPausableAuctions();
        const { handler, answer } = slowPauseMock(pauses);
        mswServer.use(handler);

        await user.click(await pauseButton());
        await waitFor(async () => expect(await pauseButton()).toHaveAttribute("aria-disabled", "true"));
        expect(isPauseShown()).toBe(false);
        answer();

        expect(await pausedNotice()).toBeVisible();
        expect(await resumeButton()).not.toHaveAttribute("aria-disabled", "true");
    });

    it.each([
        ["paused", undefined, pauseButton],
        ["resumed", PAUSED, resumeButton],
    ])("Should keep the state and say bidding wasn't %s when the bot fails", async (word, bidding, button) => {
        const { user } = await renderPausableAuctions(bidding);
        mswServer.use(changePauseFailureMock());

        await user.click(await button());

        expect(await screen.findByRole("alert")).toHaveTextContent(`Bidding wasn't ${word}`);
        expect(await button()).toBeEnabled();
        expect(isPauseShown()).toBe(bidding === PAUSED);
    });

    it("Should trust the bot when the pause worked but its answer was lost", async () => {
        const { user, changeElsewhere } = await renderPausableAuctions();
        mswServer.use(changePauseFailureMock());
        await user.click(await pauseButton());
        await screen.findByRole("alert");

        changeElsewhere(true);

        expect(await pausedNotice()).toBeVisible();
        expect(screen.queryByRole("alert")).toBeNull();
    });

    it("Should ask once on a double click", async () => {
        const { user, pauses } = await renderPausableAuctions();
        const { handler, asked, answer } = slowPauseMock(pauses);
        mswServer.use(handler);

        await user.dblClick(await pauseButton());
        answer();

        expect(await pausedNotice()).toBeVisible();
        expect(asked).toEqual([true]);
    });

    it("Should ask once when Enter is pressed again while the bot answers", async () => {
        const { user, pauses } = await renderPausableAuctions();
        const { handler, asked, answer } = slowPauseMock(pauses);
        mswServer.use(handler);
        (await pauseButton()).focus();

        await user.keyboard("{Enter}{Enter}");
        answer();

        expect(await resumeButton()).toHaveFocus();
        expect(asked).toEqual([true]);
    });

    it("Should follow and announce a change made on another device", async () => {
        const { changeElsewhere } = await renderPausableAuctions();
        await pauseButton();

        changeElsewhere(true);
        expect(await pausedNotice()).toHaveTextContent("since 14:32");
        expect(screen.getByRole("status")).toHaveTextContent("Bidding paused. Deliveries and sales continue");
        changeElsewhere(false);

        expect(await pauseButton()).toBeEnabled();
        expect(screen.getByRole("status")).toHaveTextContent("Bidding resumed");
    });

    it("Should disable the button, and say why, while the page has lost the bot", async () => {
        const { user, latestSource, isPausedInBot } = await renderPausableAuctions();
        await pauseButton();

        act(() => latestSource().cut());
        await user.click(await pauseButton());

        expect(await pauseButton()).toHaveAttribute("aria-disabled", "true");
        expect(await pauseButton()).toHaveAccessibleDescription(/until this page finds the bot again/);
        expect(isPausedInBot()).toBe(false);
    });

    it("Should still pause when only the marketplace is lost", async () => {
        const { user, tell, isPausedInBot } = await renderPausableAuctions();
        tell(connectionEntry("offline"));

        await user.click(await pauseButton());

        expect(await pausedNotice()).toBeVisible();
        expect(isPausedInBot()).toBe(true);
    });

    it("Should count down the auctions still being finished", async () => {
        const { tell } = await renderPausableAuctions(PAUSED);
        const notice = await pausedNotice();

        tell(decidedEntry("approved", { at: PAUSED_AT }), decidedEntry("approved", { ...SECOND_ITEM, at: PAUSED_AT }));
        expect(notice).toHaveTextContent("2 auctions are still being finished.");
        tell(auctionEndedEntry("lost", { at: PAUSED_AT }));
        expect(notice).toHaveTextContent("1 auction is still being finished.");
        tell(auctionEndedEntry("lost", { ...SECOND_ITEM, at: PAUSED_AT }));

        expect(notice).toHaveTextContent("No auction is left to finish.");
    });

    it("Should not say it's checking new listings while paused", async () => {
        await renderPausableAuctions(PAUSED);
        await pausedNotice();

        expect(screen.getByRole("article", { name: "No new bids while paused" })).toBeVisible();
        expect(screen.queryByText(/Checking every new listing/)).toBeNull();
        expect(screen.queryByText(/^watching/i)).toBeNull();
    });

    it("Should wait to offer the button until it knows if bidding is paused", async () => {
        await renderAuctions({}, [readPauseFailureMock()]);

        expect(await pauseButton()).toHaveAttribute("aria-disabled", "true");
        expect(await screen.findByText("Couldn't read whether bidding is paused.")).toBeVisible();
    });
});
