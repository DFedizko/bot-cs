import { expect, test } from "@playwright/test";
import { openAddDialog } from "./__steps__/open-add-dialog";
import { openEditDialog } from "./__steps__/open-edit-dialog";
import { searchCatalog } from "./__steps__/search-catalog";
import { removeThroughBotApi } from "./__steps__/remove-through-bot-api";

const ACCOUNT_ID = "9000003";
const WANTED_ITEMS_PATH = `/accounts/${ACCOUNT_ID}/wanted-items`;
const ITEM = "AWP | Asiimov (Factory New)";
const VANILLA_KARAMBIT = "★ Karambit";
const WANTED_DOPPLER = "★ Karambit | Doppler (Factory New) - Ruby";
const ADD = { name: "Add wanted item" };
const FILTER = { name: "Filter my items" };
const SAVE = { name: "Save changes" };

test("Should pause a wanted item and change page", async ({ page }) => {
    await page.goto(WANTED_ITEMS_PATH);
    const itemSwitch = page.getByRole("article", { name: ITEM, exact: true }).getByRole("switch");

    await itemSwitch.click();

    await expect(itemSwitch).not.toBeChecked();
    await expect(page.getByText(/Bot is bidding on/)).toContainText("40 of 47");

    await page.getByRole("button", { name: "Next page" }).click();

    await expect(page.getByText("Showing 25–47 of 47 items")).toBeVisible();
    await expect(page).toHaveURL(/page=2/);
});

test("Should search the catalog and add an item with a max percentage", async ({ page }) => {
    await page.goto(WANTED_ITEMS_PATH);
    const dialog = await openAddDialog(page, "karambit", VANILLA_KARAMBIT);

    await dialog.getByRole("button", { name: "−5%" }).click();
    await dialog.getByRole("button", ADD).click();

    await expect(dialog).toBeHidden();
    await expect(page.getByRole("article").first()).toHaveAccessibleName(VANILLA_KARAMBIT);
    await expect(page.getByRole("article").first()).toContainText("−5%");
    await expect(page.getByText(/Bot is bidding on/)).toContainText("42 of 48");
});

test("Should add an item with a max value in coins", async ({ page }) => {
    await page.goto(WANTED_ITEMS_PATH);
    const dialog = await openAddDialog(page, "karambit", VANILLA_KARAMBIT);

    await dialog.getByRole("radio", { name: "Fixed value" }).click();
    await dialog.getByRole("textbox", { name: "Max value" }).fill("1000");
    await dialog.getByRole("button", ADD).click();

    await expect(page.getByRole("article", { name: VANILLA_KARAMBIT, exact: true })).toContainText("10.00");
});

test("Should show which results are already added and edit one of them", async ({ page }) => {
    await page.goto(WANTED_ITEMS_PATH);
    const results = await searchCatalog(page, "karambit factory");
    await expect(results.getByRole("option", { name: "★ Karambit | Fade (Factory New)", exact: true })).toBeVisible();

    await results.getByRole("option", { name: `${WANTED_DOPPLER}, added` }).click();
    const dialog = page.getByRole("dialog", { name: "Edit wanted item" });
    await dialog.getByRole("button", { name: "−5%" }).click();
    await dialog.getByRole("button", SAVE).click();

    await expect(dialog).toBeHidden();
    await searchCatalog(page, "karambit doppler factory ruby");
    await expect(results.getByRole("option", { name: `${WANTED_DOPPLER}, added, max −5%` })).toBeVisible();
});

test("Should filter the whole list by name and keep the text after a reload", async ({ page }) => {
    await page.goto(WANTED_ITEMS_PATH);

    await page.getByRole("textbox", FILTER).fill("titan");

    await expect(page.getByRole("article")).toHaveCount(1);
    await page.reload();
    await expect(page.getByRole("textbox", FILTER)).toHaveValue("titan");
    await expect(page.getByRole("article")).toHaveAccessibleName(/Titan/);
});

test("Should search the catalog for a name the list doesn't have", async ({ page }) => {
    await page.goto(WANTED_ITEMS_PATH);
    await page.getByRole("textbox", FILTER).fill("dragon lore");

    await page.getByRole("button", { name: "Search the catalog for “dragon lore”" }).click();

    await expect(page.getByRole("combobox", { name: "Search any item" })).toHaveValue("dragon lore");
    await expect(page.getByRole("option", { name: /Dragon Lore/ }).first()).toBeVisible();
});

test("Should remove a wanted item", async ({ page }) => {
    await page.goto(WANTED_ITEMS_PATH);
    const card = page.getByRole("article", { name: ITEM, exact: true });

    await card.getByRole("button", { name: `Actions for ${ITEM}` }).click();
    await page.getByRole("menuitem", { name: "Remove" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Remove" }).click();

    await expect(card).toBeHidden();
    await expect(page.getByText(/Bot is bidding on/)).toContainText("40 of 46");
});

test("Should edit the max percentage of a wanted item", async ({ page }) => {
    await page.goto(WANTED_ITEMS_PATH);
    const card = page.getByRole("article", { name: ITEM, exact: true });
    const dialog = await openEditDialog(page, ITEM);

    await expect(dialog.getByRole("textbox", { name: "Max price vs recommended" })).toHaveValue("-3");
    await dialog.getByRole("button", { name: "−5%" }).click();
    await dialog.getByRole("button", SAVE).click();

    await expect(dialog).toBeHidden();
    await expect(card).toContainText("−5%");
});

test("Should switch a wanted item to a max value in coins", async ({ page }) => {
    await page.goto(WANTED_ITEMS_PATH);
    const card = page.getByRole("article", { name: ITEM, exact: true });
    const dialog = await openEditDialog(page, ITEM);

    await dialog.getByRole("radio", { name: "Fixed value" }).click();
    await dialog.getByRole("textbox", { name: "Max value" }).fill("15000");
    await dialog.getByRole("button", SAVE).click();

    await expect(dialog).toBeHidden();
    await expect(card).toContainText("150.00");
});

test("Should say when the item left the wanted list before saving", async ({ page }) => {
    await page.goto(WANTED_ITEMS_PATH);
    const dialog = await openEditDialog(page, ITEM);
    await dialog.getByRole("button", { name: "−5%" }).click();
    await removeThroughBotApi(page, ACCOUNT_ID, ITEM);

    await dialog.getByRole("button", SAVE).click();

    await expect(dialog.getByRole("alert")).toContainText("This item is no longer in your wanted list");
    await expect(dialog.getByRole("button", SAVE)).toBeDisabled();
});

const DRAGON_LORE = "AWP | Dragon Lore";
const dragonLoreIn = (wear: string) => `${DRAGON_LORE} (${wear})`;

test("Should add three wears of a skin at once", async ({ page }) => {
    await page.goto(WANTED_ITEMS_PATH);
    const dialog = await openAddDialog(page, "dragon lore field", dragonLoreIn("Field-Tested"));
    const wears = dialog.getByRole("group", { name: "Wears" });

    await wears.getByRole("button", { name: "Factory New" }).click();
    await wears.getByRole("button", { name: "Well-Worn" }).click();
    await dialog.getByRole("button", { name: "Add 3 wanted items" }).click();

    await expect(dialog).toBeHidden();
    await expect(page.getByText(/Bot is bidding on/)).toContainText("44 of 50");
    await expect(page.getByRole("article", { name: dragonLoreIn("Well-Worn"), exact: true })).toBeVisible();
});

test("Should add the picked item when no wear is selected", async ({ page }) => {
    await page.goto(WANTED_ITEMS_PATH);
    const dialog = await openAddDialog(page, "dragon lore field", dragonLoreIn("Field-Tested"));

    await dialog.getByRole("group", { name: "Wears" }).getByRole("button", { name: "Field-Tested" }).click();
    await dialog.getByRole("button", ADD).click();

    await expect(dialog).toBeHidden();
    await expect(page.getByRole("article").first()).toHaveAccessibleName(dragonLoreIn("Field-Tested"));
    await expect(page.getByText(/Bot is bidding on/)).toContainText("42 of 48");
});

test("Should add the other wears and say which one is already wanted", async ({ page }) => {
    await page.goto(WANTED_ITEMS_PATH);
    const first = await openAddDialog(page, "dragon lore field", dragonLoreIn("Field-Tested"));
    await first.getByRole("button", ADD).click();
    await expect(first).toBeHidden();
    const dialog = await openAddDialog(page, "dragon lore minimal", dragonLoreIn("Minimal Wear"));

    await dialog.getByRole("group", { name: "Wears" }).getByRole("button", { name: "Field-Tested" }).click();
    await dialog.getByRole("button", { name: "Add 2 wanted items" }).click();

    await expect(dialog.getByRole("alert")).toContainText("Added 1 of 2. Field-Tested: already in your wanted list");
    await expect(dialog.getByRole("button", { name: /^Add/ })).toBeDisabled();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("article", { name: dragonLoreIn("Minimal Wear"), exact: true })).toBeVisible();
});

test("Should offer only the wears a skin and its StatTrak™ version exist in", async ({ page }) => {
    await page.goto(WANTED_ITEMS_PATH);
    const dialog = await openAddDialog(page, "karambit fade minimal", "★ Karambit | Fade (Minimal Wear)");

    await expect(dialog.getByRole("group", { name: "Wears" }).getByRole("button")).toHaveText([
        "Factory New",
        "Minimal Wear",
    ]);
    await dialog.getByRole("button", { name: "Cancel" }).click();
    const stattrak = await openAddDialog(page, "stattrak karambit fade", "★ StatTrak™ Karambit | Fade (Factory New)");

    await expect(stattrak.getByRole("button", { name: "Add wanted item" })).toBeVisible();
    await expect(stattrak.getByRole("status")).toHaveCount(0);
    await expect(stattrak.getByRole("group", { name: "Wears" })).toHaveCount(0);
});
