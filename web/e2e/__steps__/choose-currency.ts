import type { Page } from "@playwright/test";

export async function chooseCurrency(page: Page, currencyName: string) {
    await page.getByRole("combobox", { name: "Currency" }).click();
    await page.getByRole("option", { name: currencyName }).click();
}
