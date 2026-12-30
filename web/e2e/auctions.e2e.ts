import { expect, test } from "@playwright/test";
import { followAuctionToWin } from "./__steps__/follow-auction-to-win";
import { openLiveAuctions } from "./__steps__/open-live-auctions";
import { pauseAndResume } from "./__steps__/pause-and-resume";
import { skipSkinPictures } from "./__steps__/skip-skin-pictures";

test.beforeEach(({ page }) => skipSkinPictures(page));

test("Should follow a skin from the match to the win", async ({ page }) => {
    await openLiveAuctions(page);

    await followAuctionToWin(page);

    const terminal = page.getByRole("log");
    await expect(terminal.getByText("match", { exact: true })).toBeVisible();
    await expect(terminal.getByText("outbid", { exact: true })).toBeVisible();
    await expect(terminal.getByText("won", { exact: true })).toBeVisible();
});

test("Should pause and resume bidding, and mark a pause on every page", async ({ page }) => {
    await openLiveAuctions(page);
    await pauseAndResume(page);
    await page.getByRole("button", { name: "Pause bidding" }).click();
    await expect(page.getByRole("button", { name: "Resume bidding" })).toBeVisible();

    await page.getByRole("link", { name: "Trades" }).click();

    await expect(page.getByRole("heading", { name: "Trades", level: 1 })).toBeVisible();
    await expect(page.getByRole("list", { name: "Bot" }).getByText("Paused")).toBeVisible();
});

test("Should reach the auctions from the menu", async ({ page }) => {
    await page.goto("/accounts/9000003/trades");

    await page.getByRole("link", { name: "Auctions" }).click();

    await expect(page.getByRole("heading", { name: "Auctions", level: 1 })).toBeVisible();
    await expect(page.getByRole("article", { name: "★ Karambit | Doppler" })).toBeVisible();
});
