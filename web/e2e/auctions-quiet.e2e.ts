import { expect, test } from "@playwright/test";
import { openQuietAuctions } from "./__steps__/open-quiet-auctions";
import { recordAnimationFiles } from "./__steps__/record-animation-files";
import { runUntilShown } from "./__steps__/run-until-shown";
import { skipSkinPictures } from "./__steps__/skip-skin-pictures";

test.use({ viewport: { width: 1440, height: 900 } });
test.beforeEach(({ page }) => skipSkinPictures(page));

test("Should play the animation until an auction starts", async ({ page }) => {
    const panel = await openQuietAuctions(page);
    await expect(panel.locator("video")).toHaveJSProperty("paused", false);

    await page.clock.fastForward("00:41");
    await runUntilShown(page.getByRole("article", { name: "AK-47 | Redline" }));

    await expect(page.locator("video")).toHaveCount(0);
});

test("Should show the still picture, and download no animation, with reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const files = recordAnimationFiles(page);

    const panel = await openQuietAuctions(page);

    await expect(panel.locator("img")).toHaveJSProperty("complete", true);
    await expect(panel.locator("img")).not.toHaveJSProperty("naturalWidth", 0);
    expect(files).toEqual([]);
});

test("Should tell how finished items look, and nothing of the wear of a case", async ({ page }) => {
    await openQuietAuctions(page);

    const finished = page.getByRole("list", { name: "Just finished" });
    await expect(finished.getByText("Covert, Field-Tested")).toBeVisible();
    await expect(page.getByRole("article", { name: "Kilowatt Case" })).toBeVisible();
    await expect(page.getByText(/wear not given|no float given/i)).toHaveCount(0);
});
