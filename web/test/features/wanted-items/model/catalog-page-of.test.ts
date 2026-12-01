import { describe, expect, it } from "bun:test";
import { catalogPageOf } from "@/features/wanted-items/model/catalog-page-of";

const PAGE_SIZE = 25;

describe("catalogPageOf", () => {
    it.each([
        [0, 1],
        [24, 1],
        [25, 2],
        [99, 4],
    ])("Should find row %i on page %i", (index, page) => {
        expect(catalogPageOf(index, PAGE_SIZE)).toBe(page);
    });
});
