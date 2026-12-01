import type { Page } from "@playwright/test";

export async function openEditDialog(page: Page, itemName: string) {
    const card = page.getByRole("article", { name: itemName, exact: true });
    await card.getByRole("button", { name: `Actions for ${itemName}` }).click();
    await page.getByRole("menuitem", { name: "Edit" }).click();
    return page.getByRole("dialog", { name: "Edit wanted item" });
}
