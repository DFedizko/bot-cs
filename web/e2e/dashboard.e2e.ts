import { expect, test } from "@playwright/test";
import { expectNoScroll } from "./__steps__/expect-no-scroll";
import { expectEvenCards } from "./__steps__/expect-even-cards";
import { expectLastPointTooltip } from "./__steps__/expect-last-point-tooltip";
import { expectStackedCharts } from "./__steps__/expect-stacked-charts";

const WANTED_ITEMS_PATH = "/accounts/9000003/wanted-items";
const DASHBOARD_PATH = "/accounts/9000003/dashboard?period=this-year";
const CUSTOM_PERIOD_PATH = "/accounts/9000003/dashboard?period=custom";
const FORECAST_ROWS = 25;
const ALMOST_TWO_YEARS_MS = 700 * 86_400_000;
const SCREENS = [
    { width: 1366, height: 768 },
    { width: 1920, height: 1080 },
    { width: 2560, height: 1440 },
];

test("Should open the dashboard from the sidebar and chart this year's trades", async ({ page }) => {
    await page.goto(WANTED_ITEMS_PATH);

    await page.getByRole("link", { name: "Dashboard" }).click();
    await page.getByRole("combobox", { name: "Period" }).click();
    await page.getByRole("option", { name: "This year" }).click();

    await expect(page).toHaveURL(/period=this-year/);
    await expect(page.getByRole("figure", { name: /Realized profit per/ })).toBeVisible();
    await expect(page.getByRole("figure", { name: "Expected capital per month" })).toBeVisible();
});

test("Should show the last month of a 24-month forecast in its own tooltip", async ({ page }) => {
    await page.goto(DASHBOARD_PATH);

    await page.getByRole("radio", { name: "24 months" }).click();

    await expect(page.getByRole("figure", { name: "Expected capital per month" }).getByRole("row")).toHaveCount(
        FORECAST_ROWS,
    );
    await expectLastPointTooltip(page, "Expected capital per month");
});

test("Should show the last month of a two-year profit chart in its own tooltip", async ({ page }) => {
    const to = new Date();
    const from = new Date(to.getTime() - ALMOST_TWO_YEARS_MS);

    await page.goto(`${CUSTOM_PERIOD_PATH}&from=${from.toISOString()}&to=${to.toISOString()}`);

    await expect(page.getByRole("figure", { name: "Realized profit per month" })).toBeVisible();
    await expectLastPointTooltip(page, "Realized profit per month");
});

SCREENS.forEach(({ width, height }) => {
    test(`Should fit the dashboard in a ${width}×${height} screen, charts stacked, without scrolling`, async ({
        page,
    }, testInfo) => {
        await page.setViewportSize({ width, height });
        await page.emulateMedia({ reducedMotion: "reduce" });
        await page.goto(DASHBOARD_PATH);
        await expect(page.getByRole("figure", { name: /Realized profit per/ })).toBeVisible();
        await expect(page.getByRole("figure", { name: "Expected capital per month" })).toBeVisible();

        await page.screenshot({ path: testInfo.outputPath(`dashboard-${width}x${height}.png`) });

        await expectNoScroll(page);
        await expectStackedCharts(page);
        await expectEvenCards(page);
    });
});
