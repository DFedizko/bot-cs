import { describe, expect, it } from "bun:test";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { mswServer } from "@/__setup__/msw-server";
import { decidedEntry } from "@/features/auctions/__builders__/activity-entries.builder";
import { changePauseFailureMock } from "@/features/auctions/__mocks__/change-pause-failure.mock";
import { slowPauseMock } from "@/features/auctions/__mocks__/slow-pause.mock";
import {
    PAUSED,
    PAUSED_AT,
    pauseButton,
    pausedNotice,
    renderPausableAuctions,
    resumeButton,
} from "./__builders__/render-pausable-auctions";

const LAST_KNOWN = "Bidding was paused when this page last heard from the bot";
const HELD_ENTER = { key: "Enter", repeat: true };

describe("AuctionsPage pause truth", () => {
    it("Should not bring an old failure back once the bot moved on", async () => {
        const { user, changeElsewhere } = await renderPausableAuctions();
        mswServer.use(changePauseFailureMock());
        await user.click(await pauseButton());
        await screen.findByRole("alert");

        changeElsewhere(true);
        await resumeButton();
        changeElsewhere(false);

        expect(await pauseButton()).toBeEnabled();
        expect(screen.queryByRole("alert")).toBeNull();
    });

    it("Should state the pause only as last known once the page has lost the bot", async () => {
        const { latestSource } = await renderPausableAuctions(PAUSED);
        const notice = await pausedNotice();

        act(() => latestSource().cut());

        expect(notice).toHaveTextContent(LAST_KNOWN);
        expect(notice).toHaveTextContent("Pausing never stops deliveries or sales.");
        expect(notice).not.toHaveTextContent("continue");
    });

    it("Should not count auctions it can't see while the tab comes back", async () => {
        const { visibility, tell } = await renderPausableAuctions(PAUSED);
        const notice = await pausedNotice();
        tell(decidedEntry("approved", { at: PAUSED_AT, endsAt: PAUSED_AT + 60_000 }));
        expect(notice).toHaveTextContent("1 auction is still being finished.");

        act(() => visibility.show(false));
        act(() => visibility.show(true));

        expect(notice).not.toHaveTextContent("being finished");
        expect(notice).toHaveTextContent("Deliveries and sales continue.");
    });

    it("Should free the button once the stream confirms, even if the answer never comes", async () => {
        const { user, pauses, changeElsewhere, isPausedInBot } = await renderPausableAuctions();
        const { handler, asked } = slowPauseMock(pauses);
        mswServer.use(handler);
        await user.click(await pauseButton());
        await waitFor(() => expect(asked).toEqual([true]));

        changeElsewhere(true);

        await waitFor(async () => expect(await resumeButton()).not.toHaveAttribute("aria-disabled", "true"));
        expect(isPausedInBot()).toBe(true);
    });

    it("Should ignore a held Enter key", async () => {
        const { isPausedInBot } = await renderPausableAuctions();

        const wasLeftToClick = fireEvent.keyDown(await pauseButton(), HELD_ENTER);

        expect(wasLeftToClick).toBe(false);
        expect(isPausedInBot()).toBe(false);
    });

    it("Should not undo a pause with a second quick press after a fast answer", async () => {
        const { user, isPausedInBot } = await renderPausableAuctions();
        (await pauseButton()).focus();

        await user.keyboard("{Enter}");
        await resumeButton();
        await user.keyboard("{Enter}");

        expect(await pausedNotice()).toBeVisible();
        expect(isPausedInBot()).toBe(true);
    });
});
