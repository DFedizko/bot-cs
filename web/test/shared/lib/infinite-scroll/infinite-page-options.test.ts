import { describe, expect, it } from "bun:test";
import { infinitePageOptions } from "@/shared/lib/infinite-scroll/infinite-page-options";
import { infinitePageBuilder } from "./__builders__/infinite-page.builder";

const START = { page: 3, jump: 0 };
const MAX_PAGES = 4;
const A_FEW_SECONDS_MS = 10_000;
const START_OF_A_JUMP = { page: 3, jump: 1 };

describe("infinitePageOptions", () => {
    it("Should start on the asked page", () => {
        expect(infinitePageOptions(START, MAX_PAGES).initialPageParam).toBe(3);
    });

    it("Should keep at most the asked number of pages", () => {
        expect(infinitePageOptions(START, MAX_PAGES).maxPages).toBe(MAX_PAGES);
    });

    it("Should follow a page with the next one while matches are left", () => {
        expect(infinitePageOptions(START, MAX_PAGES).getNextPageParam(infinitePageBuilder({ page: 2 }))).toBe(3);
    });

    it("Should go back from a page to the one before it", () => {
        expect(infinitePageOptions(START, MAX_PAGES).getPreviousPageParam(infinitePageBuilder({ page: 2 }))).toBe(1);
    });

    it("Should keep showing the pages it has while it jumps", () => {
        const kept = { pages: [infinitePageBuilder()] };

        expect(infinitePageOptions(START_OF_A_JUMP, MAX_PAGES).placeholderData(kept)).toBe(kept);
    });

    it("Should show nothing old when a new search starts", () => {
        const kept = { pages: [infinitePageBuilder()] };

        expect(infinitePageOptions(START, MAX_PAGES).placeholderData(kept)).toBeUndefined();
    });

    it("Should let pages nobody shows leave memory within seconds", () => {
        const { gcTime } = infinitePageOptions(START, MAX_PAGES);

        expect(gcTime).toBeGreaterThan(0);
        expect(gcTime).toBeLessThanOrEqual(A_FEW_SECONDS_MS);
    });
});
