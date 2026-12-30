import { expect, test } from "@playwright/test";

const TRADES_PATH = "/accounts/9000003/trades";
const RARE_SKIN = /Flip Knife \| Marble Fade/;
const RARE_PATTERN = "Fire & Ice 2nd Max";

test("Should name the rare pattern of a bought skin and tell whose ranking it is", async ({ page }) => {
    await page.goto(TRADES_PATH);
    const row = page.getByRole("table", { name: "Trades" }).getByRole("row", { name: RARE_SKIN });

    await row.getByRole("button", { name: RARE_PATTERN }).click();

    const details = page.getByRole("dialog", { name: "Pattern 16" });
    await expect(details).toContainText("collectors' opinion");
});
