import { describe, expect, it } from "bun:test";
import { nextInfinitePage } from "@/shared/lib/infinite-scroll/next-infinite-page";
import { infinitePageBuilder } from "./__builders__/infinite-page.builder";

describe("nextInfinitePage", () => {
    it("Should follow a page that leaves matches unread", () => {
        expect(nextInfinitePage(infinitePageBuilder({ page: 2, pageSize: 3, total: 8 }))).toBe(3);
    });

    it("Should stop after the page that holds the last match", () => {
        expect(nextInfinitePage(infinitePageBuilder({ page: 3, pageSize: 3, total: 8 }))).toBeUndefined();
    });

    it("Should stop after a page that ends exactly on the last match", () => {
        expect(nextInfinitePage(infinitePageBuilder({ page: 2, pageSize: 4, total: 8 }))).toBeUndefined();
    });
});
