import { expect, test } from "@playwright/test";
import { expectFitsTheScreen } from "../__steps__/expect-fits-the-screen";
import { skipSkinPictures } from "../__steps__/skip-skin-pictures";
import { startSignedAs } from "../__steps__/start-signed-as";

const ACCOUNT_PATH = "/accounts/9000003";
const MIN_CHART_HEIGHT = 150;
const PAGES = [
    { name: "wanted items", path: "/wanted-items", ready: "Next page" },
    { name: "wanted items list", path: "/wanted-items?view=list", ready: "Next page" },
    { name: "wanted items without a match", path: "/wanted-items?q=nothing%20has%20this%20name", ready: /^Search the/ },
    { name: "trades", path: "/trades", ready: "Next page" },
    { name: "auctions", path: "/auctions", ready: "Open terminal" },
    { name: "dashboard", path: "/dashboard?period=this-year", ready: /^About/ },
    {
        name: "dashboard of a long period",
        path: "/dashboard?period=custom&from=2025-01-10T00:00:00.000Z&to=2026-11-20T00:00:00.000Z",
        ready: /^About/,
    },
];

test.beforeEach(({ page }) => skipSkinPictures(page));

PAGES.forEach(({ name, path, ready }) => {
    test(`Should fit the ${name} page in the screen`, async ({ page }) => {
        await page.goto(`${ACCOUNT_PATH}${path}`);
        await expect(page.getByRole("button", { name: ready })).toBeVisible();

        await expectFitsTheScreen(page);
    });
});

test("Should fit the sign-in page in the screen", async ({ page }) => {
    await startSignedAs(page, "signed-out");
    await page.goto("/sign-in");
    await expect(page.getByRole("button", { name: "Sign in with Google" })).toBeInViewport({ ratio: 1 });

    await expectFitsTheScreen(page);
});

test("Should show no dashboard value outside its card and charts tall enough to read", async ({ page }) => {
    await page.goto(`${ACCOUNT_PATH}/dashboard?period=this-year`);
    await expect(page.locator("[data-slot=chart]")).toHaveCount(2);

    const overflows = await page
        .getByRole("list", { name: "Summary" })
        .getByRole("article")
        .evaluateAll((cards) => cards.map((card) => card.scrollWidth - card.clientWidth));
    const heights = await page
        .locator("[data-slot=chart]")
        .evaluateAll((charts) => charts.map((chart) => chart.getBoundingClientRect().height));

    expect(Math.max(...overflows)).toBeLessThanOrEqual(0);
    expect(Math.min(...heights)).toBeGreaterThanOrEqual(MIN_CHART_HEIGHT);
});
