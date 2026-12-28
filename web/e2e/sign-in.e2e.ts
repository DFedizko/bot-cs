import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { startSignedAs } from "./__steps__/start-signed-as";

const TRADES_PATH = "/accounts/9000003/trades";
const TRADES = { name: "Trades", level: 1 };
const GOOGLE_BUTTON = { name: "Sign in with Google" };
const ANIMATION = /skins-animation.*\.webm$/;
const STILL_IMAGE = /skins-still.*\.webp$/;
const PHONE = { width: 390, height: 844 };
const SPLIT_LIMIT = { width: 960, height: 800 };
const LARGE_SCREEN = { width: 1440, height: 900 };

const recordFiles = (page: Page) => {
    const files: Array<string> = [];
    page.on("request", (request) => files.push(request.url()));
    return files;
};

const openSignIn = async (page: Page) => {
    await startSignedAs(page, "signed-out");
    await page.goto("/sign-in", { waitUntil: "networkidle" });
    await page.getByRole("button", GOOGLE_BUTTON).waitFor();
};

test("Should sign in and return to the page the person wanted", async ({ page }) => {
    await startSignedAs(page, "signed-out");
    await page.goto(TRADES_PATH);

    await page.getByRole("button", GOOGLE_BUTTON).click();

    await expect(page.getByRole("heading", TRADES)).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`${TRADES_PATH}$`));
});

test("Should sign out from the sidebar and stay out", async ({ page }) => {
    await page.goto(TRADES_PATH);

    await page.getByRole("button", { name: "Sign out" }).click();

    await expect(page.getByRole("button", GOOGLE_BUTTON)).toBeVisible();
    await page.goto(TRADES_PATH);
    await expect(page.getByRole("button", GOOGLE_BUTTON)).toBeVisible();
});

test("Should explain when the Google account isn't allowed", async ({ page }) => {
    await startSignedAs(page, "refused");
    await page.goto(TRADES_PATH);

    await page.getByRole("button", GOOGLE_BUTTON).click();

    await expect(page.getByRole("alert")).toContainText("This Google account can't open the app");
    await expect(page.getByRole("button", GOOGLE_BUTTON)).toBeEnabled();
});

test("Should play the animation beside the form on a large screen", async ({ page }) => {
    await page.setViewportSize(LARGE_SCREEN);

    await openSignIn(page);

    await expect(page.locator("video")).toHaveJSProperty("paused", false);
});

[PHONE, SPLIT_LIMIT].forEach((viewport) =>
    test(`Should download no animation at ${viewport.width} px, where it is hidden`, async ({ page }) => {
        await page.setViewportSize(viewport);
        const files = recordFiles(page);

        await openSignIn(page);

        await expect(page.locator("video")).toBeHidden();
        expect(files.filter((file) => ANIMATION.test(file) || STILL_IMAGE.test(file))).toEqual([]);
    }),
);

test("Should show a still image to who prefers less motion", async ({ page }) => {
    await page.setViewportSize(LARGE_SCREEN);
    await page.emulateMedia({ reducedMotion: "reduce" });
    const files = recordFiles(page);

    await openSignIn(page);

    expect(files.some((file) => STILL_IMAGE.test(file))).toBe(true);
    expect(files.filter((file) => ANIMATION.test(file))).toEqual([]);
});
