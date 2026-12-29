import { expect, test } from "@playwright/test";

const WANTED_ITEMS_PATH = "/accounts/9000003/wanted-items";
const KARAMBIT = "★ Karambit | Doppler (Factory New) - Phase 2";

test("Should open the trades from the sidebar, search a skin and sort by return", async ({ page }) => {
    await page.goto(WANTED_ITEMS_PATH);

    await page.getByRole("link", { name: "Trades" }).click();
    const table = page.getByRole("table", { name: "Trades" });
    await expect(table.getByRole("row", { name: /AWP \| Asiimov/ }).first()).toContainText("+14.13%");
    await page.getByRole("searchbox", { name: "Search skins" }).fill("karambit");
    await expect(table.getByRole("row")).toHaveCount(2);
    await expect(table.getByRole("row").last()).toContainText(KARAMBIT);
    await page.getByRole("searchbox", { name: "Search skins" }).fill("");
    await table
        .getByRole("columnheader", { name: /Return/ })
        .getByRole("button")
        .click();

    await expect(table.getByRole("columnheader", { name: /Return/ })).toHaveAttribute("aria-sort", "descending");
    await expect(page).toHaveURL(/sort=return/);
});
