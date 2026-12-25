import { expect, test } from "@playwright/test";
import { startSignedAs } from "./__steps__/start-signed-as";

const TRADES_PATH = "/accounts/6528461/trades";
const TRADES = { name: "Trades", level: 1 };
const GOOGLE_BUTTON = { name: "Sign in with Google" };
const REEL_STILL = "none";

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

test("Should keep the reel still for who prefers less motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await startSignedAs(page, "signed-out");
    await page.goto("/sign-in");

    await page.getByRole("button", GOOGLE_BUTTON).waitFor();

    await expect(page.locator("main ul")).toHaveCSS("animation-name", REEL_STILL);
});
