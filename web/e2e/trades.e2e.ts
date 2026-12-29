import { expect, test } from "@playwright/test";

const WANTED_ITEMS_PATH = "/accounts/9000003/wanted-items";
const TRADES_PATH = "/accounts/9000003/trades";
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

test("Should show the time left of a trade lock and its exact end on hover and keyboard focus", async ({ page }) => {
    await page.goto(TRADES_PATH);
    const timeLeft = page.getByRole("button", { name: /^2d 4h left, ends .+:\d{2}:\d{2}/ });
    const exactEnd = page.getByText(/^Ends .+:\d{2}:\d{2}/);

    await timeLeft.hover();
    await expect(exactEnd).toBeVisible();
    await page.mouse.move(0, 0);
    await expect(exactEnd).toBeHidden();
    await page.getByRole("columnheader", { name: "Sold" }).getByRole("button").focus();
    await page.keyboard.press("Tab");

    await expect(timeLeft).toBeFocused();
    await expect(exactEnd).toBeVisible();
});
