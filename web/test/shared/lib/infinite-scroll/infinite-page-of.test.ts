import { describe, expect, it } from "bun:test";
import { infinitePageOf } from "@/shared/lib/infinite-scroll/infinite-page-of";

const PAGE_SIZE = 25;

describe("infinitePageOf", () => {
    it.each([
        [0, 1],
        [24, 1],
        [25, 2],
        [99, 4],
    ])("Should find row %i on page %i", (index, page) => {
        expect(infinitePageOf(index, PAGE_SIZE)).toBe(page);
    });
});
