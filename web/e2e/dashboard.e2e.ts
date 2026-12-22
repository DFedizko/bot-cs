import { expect, test } from "@playwright/test";
import { expectNoScroll } from "./__steps__/expect-no-scroll";
import { expectEvenCards } from "./__steps__/expect-even-cards";
import { expectStackedCharts } from "./__steps__/expect-stacked-charts";

const WANTED_ITEMS_PATH = "/accounts/6528461/wanted-items";
const DASHBOARD_PATH = "/accounts/6528461/dashboard?period=this-year";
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
