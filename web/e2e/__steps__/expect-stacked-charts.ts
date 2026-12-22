import { expect } from "@playwright/test";
import type { Page } from "@playwright/test";

const ROUNDING = 1;

const boxOf = async (page: Page, name: string) => {
    const box = await page.getByRole("region", { name }).boundingBox();
    if (!box) throw new Error(`The ${name} panel is not on the screen`);
    return box;
};

export async function expectStackedCharts(page: Page) {
    const profit = await boxOf(page, "Realized profit");
    const forecast = await boxOf(page, "Capital forecast");
    expect(forecast.y).toBeGreaterThanOrEqual(profit.y + profit.height);
    expect(Math.abs(forecast.width - profit.width)).toBeLessThanOrEqual(ROUNDING);
    expect(Math.abs(forecast.x - profit.x)).toBeLessThanOrEqual(ROUNDING);
}
