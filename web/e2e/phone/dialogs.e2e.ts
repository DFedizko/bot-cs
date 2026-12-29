import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { expectDialogFits } from "../__steps__/expect-dialog-fits";
import { openAddDialog } from "../__steps__/open-add-dialog";
import { openEditDialog } from "../__steps__/open-edit-dialog";
import { openMenu } from "../__steps__/open-menu";
import { searchCatalog } from "../__steps__/search-catalog";
import { skipSkinPictures } from "../__steps__/skip-skin-pictures";

const WANTED_ITEMS_PATH = "/accounts/9000003/wanted-items";
const DASHBOARD_PATH = "/accounts/9000003/dashboard?period=this-year";
const ITEM = "AWP | Asiimov (Factory New)";
const SKIN_WITH_WEARS = "★ Karambit | Fade (Factory New)";
const ABOVE_THE_KEYBOARD = { width: 360, height: 380 };
const WHOLE = { ratio: 1 };

const openKeyboard = (page: Page) => page.setViewportSize(ABOVE_THE_KEYBOARD);

test.beforeEach(({ page }) => skipSkinPictures(page));

test("Should fit the menu in the screen", async ({ page }) => {
    await page.goto(WANTED_ITEMS_PATH);

    const menu = await openMenu(page);

    await expectDialogFits(menu);
    await expect(menu.getByRole("button", { name: /Switch account/ })).toBeInViewport(WHOLE);
});

test("Should fit the item search above the keyboard and close it by touch", async ({ page }) => {
    await page.goto(WANTED_ITEMS_PATH);
    await searchCatalog(page, "karambit");
    const search = page.getByRole("dialog", { name: "Search any item" });
    await expectDialogFits(search);

    await openKeyboard(page);

    await expectDialogFits(search);
    await expect(search.getByRole("option").first()).toBeInViewport(WHOLE);
    await search.getByRole("button", { name: "Close" }).tap();
    await expect(search).toBeHidden();
});

["karambit", "asiimov", "copenhagen"].forEach((text) => {
    test(`Should show whole names when searching ${text}`, async ({ page }) => {
        await page.goto(WANTED_ITEMS_PATH);

        const results = await searchCatalog(page, text);

        await expect(results.getByRole("option").first()).toBeVisible();
        await expectDialogFits(page.getByRole("dialog", { name: "Search any item" }));
    });
});

test("Should add an item with the keyboard open", async ({ page }) => {
    await page.goto(WANTED_ITEMS_PATH);
    const dialog = await openAddDialog(page, "karambit factory", SKIN_WITH_WEARS);
    await expectDialogFits(dialog);

    await openKeyboard(page);
    await expectDialogFits(dialog);
    await dialog.getByRole("button", { name: /^Add/ }).tap();

    await expect(dialog).toBeHidden();
    await expect(page.getByRole("article").first()).toHaveAccessibleName(SKIN_WITH_WEARS);
});

test("Should fit the edit dialog in the screen", async ({ page }) => {
    await page.goto(WANTED_ITEMS_PATH);

    const dialog = await openEditDialog(page, ITEM);

    await expectDialogFits(dialog);
    await expect(dialog.getByRole("button", { name: "Save changes" })).toBeInViewport(WHOLE);
});

test("Should fit the remove dialog in the screen", async ({ page }) => {
    await page.goto(WANTED_ITEMS_PATH);
    await page.getByRole("button", { name: `Actions for ${ITEM}` }).tap();
    await page.getByRole("menuitem", { name: "Remove" }).tap();

    const dialog = page.getByRole("alertdialog");

    await expectDialogFits(dialog);
    await expect(dialog.getByRole("button", { name: "Remove" })).toBeInViewport(WHOLE);
});

test("Should fit the custom period in the screen", async ({ page }) => {
    await page.goto(DASHBOARD_PATH);
    await page.getByRole("button", { name: /–/ }).tap();

    const picker = page.getByRole("dialog", { name: "Custom period" });

    await expectDialogFits(picker);
    await expect(picker.getByRole("button", { name: "Apply" })).toBeInViewport(WHOLE);
});
