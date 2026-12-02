import { describe, expect, it } from "bun:test";
import { toVirtualRows } from "@/shared/lib/infinite-scroll/to-virtual-rows";
import { infinitePageBuilder } from "./__builders__/infinite-page.builder";

const ROW_HEIGHT = 64;
const NO_FAILED_PAGE = null;
const FAILED_FIRST_PAGE = 1;
const KEPT_PAGES = [infinitePageBuilder({ page: 2 })];

const slot = (index: number) => ({ index, start: index * ROW_HEIGHT, size: ROW_HEIGHT });

describe("toVirtualRows", () => {
    it("Should show the item of a row on a kept page", () => {
        const [row] = toVirtualRows([slot(3)], KEPT_PAGES, NO_FAILED_PAGE);

        expect(row.item).toBe("Item 3");
    });

    it("Should keep the row's place in the whole list", () => {
        const [row] = toVirtualRows([slot(4)], KEPT_PAGES, NO_FAILED_PAGE);

        expect(row).toMatchObject({ index: 4, start: 4 * ROW_HEIGHT, size: ROW_HEIGHT });
    });

    it("Should show a skeleton for a row of a page that isn't kept", () => {
        const [row] = toVirtualRows([slot(0)], KEPT_PAGES, NO_FAILED_PAGE);

        expect(row.item).toBeNull();
    });

    it("Should not mark a row that is only loading as failed", () => {
        const [row] = toVirtualRows([slot(0)], KEPT_PAGES, NO_FAILED_PAGE);

        expect(row.failed).toBe(false);
    });

    it("Should mark a row of the page that failed to load", () => {
        const [row] = toVirtualRows([slot(0)], KEPT_PAGES, FAILED_FIRST_PAGE);

        expect(row.failed).toBe(true);
    });

    it("Should not mark a loaded row as failed", () => {
        const [row] = toVirtualRows([slot(3)], KEPT_PAGES, FAILED_FIRST_PAGE);

        expect(row.failed).toBe(false);
    });

    it("Should mark only the first shown row of the failed page", () => {
        const rows = toVirtualRows([slot(1), slot(2)], KEPT_PAGES, FAILED_FIRST_PAGE);

        expect(rows.map(({ failed }) => failed)).toEqual([true, false]);
    });
});
