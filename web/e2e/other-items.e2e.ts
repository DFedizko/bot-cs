import { expect, test } from "@playwright/test";
import { openAddDialog } from "./__steps__/open-add-dialog";

const WANTED_ITEMS_PATH = "/accounts/6528461/wanted-items";
const STICKER = "Sticker | s1mple (Gold) | Stockholm 2021";
const CASE = "Fracture Case";
const ADD = { name: "Add wanted item" };
const WEARS = { name: "Wears" };

test("Should search a sticker and add it without a wear", async ({ page }) => {
    await page.goto(WANTED_ITEMS_PATH);
    const dialog = await openAddDialog(page, "s1mple gold", STICKER);

    await expect(dialog.getByRole("region", { name: STICKER })).toContainText("Extraordinary · Sticker");
    await expect(dialog.getByRole("group", WEARS)).toHaveCount(0);
    await dialog.getByRole("button", ADD).click();

    const card = page.getByRole("article", { name: STICKER, exact: true });
    await expect(card).toContainText("Extraordinary");
    await expect(card).toContainText("Sticker");
    await expect(page.getByText(/Bot is bidding on/)).toContainText("42 of 48");
});

test("Should search a case and add it without a wear", async ({ page }) => {
    await page.goto(WANTED_ITEMS_PATH);
    await page.getByRole("button", ADD).click();
    await page.getByRole("combobox", { name: "Search any item" }).fill("fracture case");

    await expect(page.getByRole("option", { name: CASE, exact: true })).toContainText("Base Grade · Case");
    await page.getByRole("option", { name: CASE, exact: true }).click();
    const dialog = page.getByRole("dialog", ADD);
    await expect(dialog.getByRole("group", WEARS)).toHaveCount(0);
    await dialog.getByRole("button", ADD).click();

    await expect(page.getByRole("article").first()).toHaveAccessibleName(CASE);
    await expect(page.getByRole("article").first()).toContainText("Base Grade");
});
