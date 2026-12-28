import { expect } from "@playwright/test";
import type { Page } from "@playwright/test";

const COLUMN_COUNTS = [2, 3, 4, 6, 8];
const ROUNDING = 1;

export async function expectNoGridGap(page: Page) {
    const grid = page.getByRole("list", { name: "Wanted items", exact: true });
    const { columns, cards, gap } = await grid.evaluate((list) => {
        const edges = [...list.children].map((card) => card.getBoundingClientRect());
        return {
            columns: new Set(edges.map(({ left }) => Math.round(left))).size,
            cards: edges.length,
            gap: list.getBoundingClientRect().right - (edges.at(-1)?.right ?? 0),
        };
    });
    expect(COLUMN_COUNTS).toContain(columns);
    expect(cards % columns).toBe(0);
    expect(Math.abs(gap)).toBeLessThanOrEqual(ROUNDING);
}
