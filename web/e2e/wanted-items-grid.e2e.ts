import { expect, test } from "@playwright/test";
import { expectNoGridGap } from "./__steps__/expect-no-grid-gap";
import { skipSkinPictures } from "./__steps__/skip-skin-pictures";

const WANTED_ITEMS_PATH = "/accounts/9000003/wanted-items";
const PHONE = { width: 360, columns: 2 };
const SCREENS = [
    { width: 768, open: 3, collapsed: 4 },
    { width: 1024, open: 4, collapsed: 4 },
    { width: 1440, open: 6, collapsed: 6 },
    { width: 1920, open: 6, collapsed: 8 },
    { width: 2560, open: 8, collapsed: 8 },
];
const HEIGHT = 900;
const PAGE_SIZE = 24;

test.beforeEach(({ page }) => skipSkinPictures(page));

test("Should fill every row of a full page on a phone", async ({ page }) => {
    await page.setViewportSize({ width: PHONE.width, height: HEIGHT });
    await page.goto(WANTED_ITEMS_PATH);
    await expect(page.getByRole("article")).toHaveCount(PAGE_SIZE);

    await expectNoGridGap(page, PHONE.columns);
});

SCREENS.forEach(({ width, open, collapsed }) => {
    test(`Should fill every row at ${width} px with the sidebar open and collapsed`, async ({ page }) => {
        const toggle = page.getByRole("button", { name: "Toggle sidebar" });
        await page.setViewportSize({ width, height: HEIGHT });
        await page.goto(WANTED_ITEMS_PATH);
        await expect(page.getByRole("article")).toHaveCount(PAGE_SIZE);
        await expect(toggle).toHaveAttribute("aria-expanded", "true");
        await expectNoGridGap(page, open);

        await toggle.click();

        await expect(toggle).toHaveAttribute("aria-expanded", "false");
        await expect(() => expectNoGridGap(page, collapsed)).toPass();
    });
});
