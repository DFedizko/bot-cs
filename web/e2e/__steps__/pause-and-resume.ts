import { expect } from "@playwright/test";
import type { Page } from "@playwright/test";

export async function pauseAndResume(page: Page) {
    const notice = page.getByRole("region", { name: "Bidding paused" });
    await page.getByRole("button", { name: "Pause bidding" }).click();
    await expect(notice.getByRole("heading", { name: "Bidding paused since" })).toBeVisible();
    await expect(notice).toContainText("still being finished");
    await expect(notice).toContainText("Deliveries and sales continue.");
    await expect(page.getByRole("article", { name: "★ Karambit | Doppler" })).toBeVisible();
    await page.getByRole("button", { name: "Resume bidding" }).click();
    await expect(notice).toBeHidden();
    await expect(page.getByRole("button", { name: "Pause bidding" })).toBeEnabled();
}
