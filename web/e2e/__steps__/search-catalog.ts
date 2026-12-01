import type { Page } from "@playwright/test";

export async function searchCatalog(page: Page, text: string) {
    await page.getByRole("button", { name: "Add wanted item" }).click();
    await page.getByRole("combobox", { name: "Search any item" }).fill(text);
    return page.getByRole("listbox");
}
