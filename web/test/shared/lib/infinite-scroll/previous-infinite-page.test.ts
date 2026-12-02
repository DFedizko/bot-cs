import { describe, expect, it } from "bun:test";
import { previousInfinitePage } from "@/shared/lib/infinite-scroll/previous-infinite-page";
import { infinitePageBuilder } from "./__builders__/infinite-page.builder";

describe("previousInfinitePage", () => {
    it("Should come before a later page", () => {
        expect(previousInfinitePage(infinitePageBuilder({ page: 3 }))).toBe(2);
    });

    it("Should have nothing before the first page", () => {
        expect(previousInfinitePage(infinitePageBuilder({ page: 1 }))).toBeUndefined();
    });
});
