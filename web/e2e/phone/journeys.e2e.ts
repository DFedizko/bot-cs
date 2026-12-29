import { expect, test } from "@playwright/test";
import { openMenu } from "../__steps__/open-menu";
import { skipSkinPictures } from "../__steps__/skip-skin-pictures";

const WANTED_ITEMS_PATH = "/accounts/9000003/wanted-items";
const TRADES_PATH = "/accounts/9000003/trades";
const DASHBOARD_PATH = "/accounts/9000003/dashboard";
const ITEM = "AWP | Asiimov (Factory New)";
const VANILLA_KARAMBIT = "★ Karambit";
const KARAMBIT_TRADE = "★ Karambit | Doppler (Factory New) - Phase 2";
const ADD = { name: "Add wanted item" };

test.beforeEach(({ page }) => skipSkinPictures(page));

test("Should go to each page from the menu, which closes behind it", async ({ page }) => {
    await page.goto(WANTED_ITEMS_PATH);

    await (await openMenu(page)).getByRole("link", { name: "Trades" }).tap();
    await expect(page.getByRole("dialog", { name: "Menu" })).toBeHidden();
    await expect(page.getByRole("heading", { name: "Trades", level: 1 })).toBeInViewport({ ratio: 1 });
    await (await openMenu(page)).getByRole("link", { name: "Dashboard" }).tap();
    await expect(page.getByRole("heading", { name: "Dashboard", level: 1 })).toBeInViewport({ ratio: 1 });
    await (await openMenu(page)).getByRole("link", { name: "Wanted items" }).tap();

    await expect(page.getByRole("heading", { name: "Wanted items", level: 1 })).toBeInViewport({ ratio: 1 });
});

test("Should switch account from the menu", async ({ page }) => {
    await page.goto(TRADES_PATH);
    const menu = await openMenu(page);

    await menu.getByRole("button", { name: /Switch account/ }).tap();
    await page.getByRole("menuitem", { name: /Sample alt/ }).tap();

    await expect(page).toHaveURL(/accounts\/9000004\/wanted-items/);
    await expect(menu).toBeHidden();
});

test("Should sign out from the menu", async ({ page }) => {
    await page.goto(TRADES_PATH);

    await (await openMenu(page)).getByRole("button", { name: "Sign out" }).tap();

    await expect(page.getByRole("button", { name: "Sign in with Google" })).toBeVisible();
});

test("Should add a wanted item", async ({ page }) => {
    await page.goto(WANTED_ITEMS_PATH);
    await page.getByRole("button", ADD).tap();
    await page.getByRole("combobox", { name: "Search any item" }).fill("karambit");
    await page.getByRole("option", { name: VANILLA_KARAMBIT, exact: true }).tap();

    await page.getByRole("dialog", ADD).getByRole("button", ADD).tap();

    await expect(page.getByRole("article").first()).toHaveAccessibleName(VANILLA_KARAMBIT);
});

test("Should turn a wanted item off and go to the next page", async ({ page }) => {
    await page.goto(WANTED_ITEMS_PATH);
    const itemSwitch = page.getByRole("article", { name: ITEM, exact: true }).getByRole("switch");

    await itemSwitch.tap();
    await expect(itemSwitch).not.toBeChecked();
    await page.getByRole("button", { name: "Next page" }).tap();

    await expect(page.getByText("Showing 25–47 of 47 items")).toBeVisible();
});

test("Should filter the trades, sort them and go to the next page", async ({ page }) => {
    await page.goto(TRADES_PATH);
    const trades = page.getByRole("list", { name: "Trades" }).getByRole("article");

    await page.getByRole("searchbox", { name: "Search skins" }).fill("karambit");
    await expect(trades).toHaveCount(1);
    await expect(trades).toHaveAccessibleName(KARAMBIT_TRADE);
    await page.getByRole("searchbox", { name: "Search skins" }).fill("");
    await page.getByRole("button", { name: /^Sort:/ }).tap();
    await page.getByRole("menuitemradio", { name: "Return", exact: true }).tap();
    await expect(page).toHaveURL(/sort=return/);
    await page.getByRole("button", { name: "Next page" }).tap();

    await expect(page.getByText("Showing 21–26 of 26 trades")).toBeVisible();
});

test("Should change the dashboard's period and forecast", async ({ page }) => {
    await page.goto(DASHBOARD_PATH);

    await page.getByRole("combobox", { name: "Period" }).tap();
    await page.getByRole("option", { name: "This year" }).tap();
    await expect(page).toHaveURL(/period=this-year/);
    await page.getByRole("radio", { name: "24 months" }).tap();

    await expect(page.getByRole("radio", { name: "24 months" })).toBeChecked();
});
