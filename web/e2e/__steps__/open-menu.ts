import type { Page } from "@playwright/test";

export async function openMenu(page: Page) {
    await page.getByRole("button", { name: "Open menu" }).tap();
    return page.getByRole("dialog", { name: "Menu" });
}
