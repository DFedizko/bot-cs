import { expect, test } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";
import { expectedAwpName } from "./__steps__/expected-awp-name";
import { searchCatalog } from "./__steps__/search-catalog";

const WANTED_ITEMS_PATH = "/accounts/6528461/wanted-items";
const AWP_MATCHES = 130;
const FIRST_AWP = "AWP | Asiimov (Battle-Scarred)";
const LAST_AWP = "StatTrak™ AWP | Wildfire (Well-Worn)";
const WHEEL_STEP = 400;
const WHEEL_STEPS_TO_END = 24;
const ROWS_NEAR_SCREEN = 20;
const SECOND_PAGE_FIRST_ROW = "26";
const STEPS_TO_SECOND_PAGE = 25;
const CATALOG_PATH = "/catalog/items";
const FIRST_PAGE = "1";
const MIDDLE_PAGE = "3";

const scrollBy = async (page: Page, list: Locator, distance: number, steps: number) => {
    await list.hover();
    await Array.from({ length: steps }).reduce<Promise<void>>(async (previous) => {
        await previous;
        await page.mouse.wheel(0, distance);
    }, Promise.resolve());
};

const renderedRows = (list: Locator) =>
    list.getByRole("option").evaluateAll((options) =>
        options.map((option) => ({
            position: Number(option.getAttribute("aria-posinset")),
            name: option.getAttribute("data-value"),
        })),
    );

const expectRowsInOrder = async (list: Locator) => {
    const rows = await renderedRows(list);
    expect(rows.map(({ name }) => name)).toEqual(rows.map(({ position }) => expectedAwpName(position)));
};

const watchPagesAsked = (page: Page) => {
    const asked: Array<string | null> = [];
    page.on("request", (request) => {
        const url = new URL(request.url());
        if (url.pathname.endsWith(CATALOG_PATH)) asked.push(url.searchParams.get("page"));
    });
    return asked;
};

test("Should scroll to the end of a long result list and back to the top", async ({ page }) => {
    await page.goto(WANTED_ITEMS_PATH);
    const asked = watchPagesAsked(page);
    const list = await searchCatalog(page, "awp");
    await expect(page.getByText(`${AWP_MATCHES} results`)).toBeVisible();

    await scrollBy(page, list, WHEEL_STEP, WHEEL_STEPS_TO_END);

    await expect(list.getByRole("option", { name: LAST_AWP })).toBeInViewport();
    await expectRowsInOrder(list);
    const askedBeforeGoingBack = asked.length;

    await scrollBy(page, list, -WHEEL_STEP, WHEEL_STEPS_TO_END);

    await expect(list.getByRole("option", { name: FIRST_AWP })).toBeInViewport();
    await expectRowsInOrder(list);
    expect(asked.slice(askedBeforeGoingBack)).toContain(FIRST_PAGE);
});

test("Should keep only the rows near the screen in the page", async ({ page }) => {
    await page.goto(WANTED_ITEMS_PATH);
    const list = await searchCatalog(page, "awp");
    await expect(page.getByText(`${AWP_MATCHES} results`)).toBeVisible();

    await scrollBy(page, list, WHEEL_STEP, WHEEL_STEPS_TO_END / 2);

    await expect(list.getByRole("option").first()).toBeVisible();
    expect(await list.locator("[cmdk-item], [data-testid=loading-row]").count()).toBeLessThan(ROWS_NEAR_SCREEN);
});

test("Should move the selection down across a page boundary with the keyboard", async ({ page }) => {
    await page.goto(WANTED_ITEMS_PATH);
    const list = await searchCatalog(page, "awp");
    await expect(list.getByRole("option", { name: FIRST_AWP, selected: true })).toBeVisible();

    await Array.from({ length: STEPS_TO_SECOND_PAGE }).reduce<Promise<void>>(async (previous) => {
        await previous;
        await page.keyboard.press("ArrowDown");
    }, Promise.resolve());

    const selected = list.getByRole("option", { selected: true });
    await expect(selected).toHaveAttribute("aria-posinset", SECOND_PAGE_FIRST_ROW);
    await expect(selected).toBeInViewport();
});

test("Should go back to the top for a new text", async ({ page }) => {
    await page.goto(WANTED_ITEMS_PATH);
    const list = await searchCatalog(page, "awp");
    await expect(page.getByText(`${AWP_MATCHES} results`)).toBeVisible();
    await scrollBy(page, list, WHEEL_STEP, WHEEL_STEPS_TO_END / 2);

    await page.getByRole("combobox", { name: "Search any item" }).fill("awp fade");

    const first = list.getByRole("option", { name: "AWP | Fade (Battle-Scarred)", selected: true });
    await expect(first).toBeInViewport();
});

test("Should jump to the end of the list without fetching every page between", async ({ page }) => {
    await page.goto(WANTED_ITEMS_PATH);
    const asked = watchPagesAsked(page);
    const list = await searchCatalog(page, "awp");
    await expect(page.getByText(`${AWP_MATCHES} results`)).toBeVisible();
    const askedBeforeJump = asked.length;

    await list.evaluate((element) => element.scrollTo({ top: element.scrollHeight }));

    await expect(list.getByRole("option", { name: LAST_AWP })).toBeInViewport();
    await expectRowsInOrder(list);
    expect(asked.slice(askedBeforeJump)).not.toContain(MIDDLE_PAGE);
});

test("Should load the first rows again with Home after scrolling to the end", async ({ page }) => {
    await page.goto(WANTED_ITEMS_PATH);
    const list = await searchCatalog(page, "awp");
    await expect(page.getByText(`${AWP_MATCHES} results`)).toBeVisible();
    await scrollBy(page, list, WHEEL_STEP, WHEEL_STEPS_TO_END);
    await expect(list.getByRole("option", { name: LAST_AWP })).toBeInViewport();

    await page.keyboard.press("Home");

    await expect(list.getByRole("option", { name: FIRST_AWP, selected: true })).toBeInViewport();
    await expectRowsInOrder(list);
});
