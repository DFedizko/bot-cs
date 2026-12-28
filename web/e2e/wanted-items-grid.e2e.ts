import { expect, test } from "@playwright/test";
import { expectNoGridGap } from "./__steps__/expect-no-grid-gap";
import { skipSkinPictures } from "./__steps__/skip-skin-pictures";

const WANTED_ITEMS_PATH = "/accounts/9000003/wanted-items";
const PHONE_WIDTH = 360;
const SIDEBAR_WIDTHS = [768, 1024, 1440, 1920, 2560];
const HEIGHT = 900;
const PAGE_SIZE = 24;

test.beforeEach(({ page }) => skipSkinPictures(page));

test("Should fill every row of a full page on a phone", async ({ page }) => {
    await page.setViewportSize({ width: PHONE_WIDTH, height: HEIGHT });
    await page.goto(WANTED_ITEMS_PATH);
    await expect(page.getByRole("article")).toHaveCount(PAGE_SIZE);

    await expectNoGridGap(page);
});

SIDEBAR_WIDTHS.forEach((width) => {
    test(`Should fill every row at ${width} px with the sidebar open and collapsed`, async ({ page }) => {
        const toggle = page.getByRole("button", { name: "Toggle sidebar" });
        await page.setViewportSize({ width, height: HEIGHT });
        await page.goto(WANTED_ITEMS_PATH);
        await expect(page.getByRole("article")).toHaveCount(PAGE_SIZE);
        await expect(toggle).toHaveAttribute("aria-expanded", "true");
        await expectNoGridGap(page);

        await toggle.click();

        await expect(toggle).toHaveAttribute("aria-expanded", "false");
        await expect(() => expectNoGridGap(page)).toPass();
    });
});
