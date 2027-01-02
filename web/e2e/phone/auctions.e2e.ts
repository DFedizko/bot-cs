import { expect, test } from "@playwright/test";
import { expectFitsTheScreen } from "../__steps__/expect-fits-the-screen";
import { followAuctionToWin } from "../__steps__/follow-auction-to-win";
import { openLiveAuctions } from "../__steps__/open-live-auctions";
import { openQuietAuctions } from "../__steps__/open-quiet-auctions";
import { pauseAndResume } from "../__steps__/pause-and-resume";
import { recordAnimationFiles } from "../__steps__/record-animation-files";
import { skipSkinPictures } from "../__steps__/skip-skin-pictures";

test.beforeEach(({ page }) => skipSkinPictures(page));

test("Should follow a skin from the match to the win on a phone", async ({ page }) => {
    await openLiveAuctions(page);

    await followAuctionToWin(page);
});

test("Should open the terminal in its own view and go back", async ({ page }) => {
    await openLiveAuctions(page);

    await page.getByRole("button", { name: "Open terminal" }).tap();
    await expect(page.getByRole("log")).toBeVisible();
    await expect(page.getByRole("list", { name: "First auction" })).toBeVisible();
    await expectFitsTheScreen(page);
    await page.getByRole("button", { name: "Close terminal" }).tap();

    await expect(page.getByRole("log")).toBeHidden();
    await expect(page.getByRole("button", { name: "Open terminal" })).toBeVisible();
});

test("Should pause and resume bidding on a phone", async ({ page }) => {
    await openLiveAuctions(page);
    await pauseAndResume(page);

    await page.getByRole("button", { name: "Pause bidding" }).tap();

    await expect(page.getByRole("button", { name: "Resume bidding" })).toBeVisible();
    await expectFitsTheScreen(page);
});

test("Should show the still picture, and download no animation, on a phone", async ({ page }) => {
    const files = recordAnimationFiles(page);

    const panel = await openQuietAuctions(page);

    await expect(panel.locator("img")).not.toHaveJSProperty("naturalWidth", 0);
    await expect(page.getByRole("article", { name: "Kilowatt Case" })).toBeVisible();
    await expectFitsTheScreen(page);
    expect(files).toEqual([]);
});
