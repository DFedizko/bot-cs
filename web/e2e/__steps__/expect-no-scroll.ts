import { expect } from "@playwright/test";
import type { Page } from "@playwright/test";

const MIN_CHART_HEIGHT = 160;

const findClippedBoxes = (page: Page) =>
    page.evaluate(() => {
        const ROUNDING = 1;
        const dashboard = document.querySelector("section[aria-label='Dashboard']");
        const boxes = [...(dashboard?.querySelectorAll("article, section, figure, header") ?? [])];
        const clipped = [document.documentElement, ...(dashboard ? [dashboard] : [])].filter(
            (element) => element.scrollHeight > element.clientHeight + ROUNDING,
        );
        const outside = boxes.filter((box) => box.getBoundingClientRect().bottom > window.innerHeight + ROUNDING);
        return [...clipped, ...outside].map((element) => element.outerHTML.slice(0, 80));
    });

const chartHeights = (page: Page) =>
    page.locator("figure").evaluateAll((figures) => figures.map((figure) => figure.getBoundingClientRect().height));

export async function expectNoScroll(page: Page) {
    expect(await findClippedBoxes(page)).toEqual([]);
    expect((await chartHeights(page)).every((height) => height >= MIN_CHART_HEIGHT)).toBe(true);
}
