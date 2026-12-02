import { describe, expect, it } from "bun:test";
import { findInfiniteItem } from "@/shared/lib/infinite-scroll/find-infinite-item";
import { infinitePageBuilder } from "./__builders__/infinite-page.builder";

const KEPT_PAGES = [infinitePageBuilder({ page: 2 }), infinitePageBuilder({ page: 3 })];

describe("findInfiniteItem", () => {
    it("Should find the item of a row on a kept page", () => {
        expect(findInfiniteItem(KEPT_PAGES, 4)).toBe("Item 4");
    });

    it("Should find the last item of the last kept page", () => {
        expect(findInfiniteItem(KEPT_PAGES, 7)).toBe("Item 7");
    });

    it("Should find nothing for a row of a page that isn't kept", () => {
        expect(findInfiniteItem(KEPT_PAGES, 1)).toBeUndefined();
    });

    it("Should find nothing before any page arrives", () => {
        expect(findInfiniteItem([], 0)).toBeUndefined();
    });
});
