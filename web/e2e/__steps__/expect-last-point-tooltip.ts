import { expect } from "@playwright/test";
import type { Page } from "@playwright/test";

const INSIDE_LAST_POINT = 12;

export async function expectLastPointTooltip(page: Page, chartName: string | RegExp) {
    const figure = page.getByRole("figure", { name: chartName });
    const lastRow = figure.getByRole("row").last();
    const title = await lastRow.getByRole("rowheader").innerText();
    const value = await lastRow.getByRole("cell").innerText();
    const chart = figure.locator("[data-slot=chart]");
    const box = await chart.boundingBox();
    if (!box) throw new Error(`The ${chartName} chart is not on the screen`);

    await chart.hover({ position: { x: box.width - INSIDE_LAST_POINT, y: box.height / 2 } });

    await expect(figure.getByRole("status")).toContainText(title);
    await expect(figure.getByRole("status")).toContainText(value);
}
