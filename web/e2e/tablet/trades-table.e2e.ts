import { expect, test } from "@playwright/test";
import { skipSkinPictures } from "../__steps__/skip-skin-pictures";

const TRADES_PATH = "/accounts/9000003/trades";
const KARAMBIT = "★ Karambit | Doppler (Factory New)";

test.beforeEach(({ page }) => skipSkinPictures(page));

test("Should show there is more to the right and keep the skin in view while scrolling", async ({ page }) => {
    await page.goto(TRADES_PATH);
    const table = page.getByRole("table", { name: "Trades" });
    const soldHead = table.getByRole("columnheader", { name: "Sold" });
    const skin = table.getByRole("cell", { name: KARAMBIT }).getByText(KARAMBIT);
    await expect(skin).toBeInViewport({ ratio: 1 });
    await expect(soldHead).not.toBeInViewport();
    await expect(table.locator("..")).toHaveCSS("background-image", /gradient.*gradient/);

    await soldHead.scrollIntoViewIfNeeded();

    await expect(soldHead).toBeInViewport({ ratio: 1 });
    await expect(skin).toBeInViewport({ ratio: 1 });
});
