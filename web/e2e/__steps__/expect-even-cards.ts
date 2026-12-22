import { expect } from "@playwright/test";
import type { Page } from "@playwright/test";

const ROUNDING = 1;

const spreadOf = (values: ReadonlyArray<number>) => Math.max(...values) - Math.min(...values);

export async function expectEvenCards(page: Page) {
    const summary = page.getByRole("list", { name: "Summary" });
    const cards = await summary.getByRole("article").evaluateAll((articles) =>
        articles.map((article) => ({
            height: article.getBoundingClientRect().height,
            figureTop: article.querySelector("p")?.getBoundingClientRect().top ?? 0,
        })),
    );
    expect(spreadOf(cards.map(({ height }) => height))).toBeLessThanOrEqual(ROUNDING);
    expect(spreadOf(cards.map(({ figureTop }) => figureTop))).toBeLessThanOrEqual(ROUNDING);
}
