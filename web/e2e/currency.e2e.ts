import { expect, test } from "@playwright/test";
import { chooseCurrency } from "./__steps__/choose-currency";
import { openAddDialog } from "./__steps__/open-add-dialog";

const WANTED_ITEMS_PATH = "/accounts/6528461/wanted-items";
const VANILLA_KARAMBIT = "★ Karambit";
const US_DOLLARS = "US dollars ($)";

test("Should show every amount in the chosen currency and keep it after a reload", async ({ page }) => {
    await page.goto(WANTED_ITEMS_PATH);
    const accountChip = page.getByRole("button", { name: /Switch account/ });
    await expect(accountChip).toContainText("12,480.36");

    await chooseCurrency(page, "Euros (€)");

    await expect(accountChip).toContainText("€7,010.92");
    await page.reload();
    await expect(page.getByRole("combobox", { name: "Currency" })).toContainText("EUR");
    await expect(accountChip).toContainText("€7,010.92");
});

test("Should type 3, 0, 0 as $3.00 and add the item with that max", async ({ page }) => {
    await page.goto(WANTED_ITEMS_PATH);
    await chooseCurrency(page, US_DOLLARS);
    const dialog = await openAddDialog(page, "karambit", VANILLA_KARAMBIT);

    await dialog.getByRole("radio", { name: "Fixed value" }).click();
    const maxValue = dialog.getByRole("textbox", { name: "Max value" });
    await expect(dialog.getByText("$", { exact: true })).toBeVisible();
    await maxValue.pressSequentially("3");
    await expect(maxValue).toHaveValue("0.03");
    await maxValue.pressSequentially("0");
    await expect(maxValue).toHaveValue("0.30");
    await maxValue.pressSequentially("0");
    await expect(maxValue).toHaveValue("3.00");
    await dialog.getByRole("button", { name: "Add wanted item" }).click();

    await expect(page.getByRole("article", { name: VANILLA_KARAMBIT, exact: true })).toContainText("$3.00");
});
