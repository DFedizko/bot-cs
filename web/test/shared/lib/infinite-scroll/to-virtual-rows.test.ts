import { describe, expect, it } from "bun:test";
import { toVirtualRows } from "@/shared/lib/infinite-scroll/to-virtual-rows";
import { infinitePageBuilder } from "./__builders__/infinite-page.builder";

const ROW_HEIGHT = 64;
const NO_FAILED_PAGE = null;
const FAILED_FIRST_PAGE = 1;
const FAILED_THIRD_PAGE = 3;
const EVERY_ROW_SHOWN = null;
const KEPT_PAGES = [infinitePageBuilder({ page: 2 })];

const slot = (index: number) => ({ index, start: index * ROW_HEIGHT, size: ROW_HEIGHT });

describe("toVirtualRows", () => {
    it("Should show the item of a row on a kept page", () => {
        const [row] = toVirtualRows([slot(3)], KEPT_PAGES, NO_FAILED_PAGE, EVERY_ROW_SHOWN);

        expect(row.item).toBe("Item 3");
    });

    it("Should keep the row's place in the whole list", () => {
        const [row] = toVirtualRows([slot(4)], KEPT_PAGES, NO_FAILED_PAGE, EVERY_ROW_SHOWN);

        expect(row).toMatchObject({ index: 4, start: 4 * ROW_HEIGHT, size: ROW_HEIGHT });
    });

    it("Should show a skeleton for a row of a page that isn't kept", () => {
        const [row] = toVirtualRows([slot(0)], KEPT_PAGES, NO_FAILED_PAGE, EVERY_ROW_SHOWN);

        expect(row.item).toBeNull();
    });

    it("Should not mark a row that is only loading as failed", () => {
        const [row] = toVirtualRows([slot(0)], KEPT_PAGES, NO_FAILED_PAGE, EVERY_ROW_SHOWN);

        expect(row.failed).toBe(false);
    });

    it("Should mark a row of the page that failed to load", () => {
        const [row] = toVirtualRows([slot(0)], KEPT_PAGES, FAILED_FIRST_PAGE, EVERY_ROW_SHOWN);

        expect(row.failed).toBe(true);
    });

    it("Should not mark a loaded row as failed", () => {
        const [row] = toVirtualRows([slot(3)], KEPT_PAGES, FAILED_FIRST_PAGE, EVERY_ROW_SHOWN);

        expect(row.failed).toBe(false);
    });

    it("Should put the error on the last shown row of a failed earlier page, next to the kept rows", () => {
        const rows = toVirtualRows([slot(0), slot(1), slot(2), slot(3)], KEPT_PAGES, FAILED_FIRST_PAGE, {
            first: 1,
            last: 3,
        });

        expect(rows.map(({ failed }) => failed)).toEqual([false, false, true, false]);
    });

    it("Should put the error on the first shown row of a failed later page, next to the kept rows", () => {
        const rows = toVirtualRows([slot(5), slot(6), slot(7), slot(8)], KEPT_PAGES, FAILED_THIRD_PAGE, {
            first: 6,
            last: 8,
        });

        expect(rows.map(({ failed }) => failed)).toEqual([false, true, false, false]);
    });

    it("Should keep the error off the rows rendered outside the view", () => {
        const rows = toVirtualRows([slot(6), slot(7), slot(8)], KEPT_PAGES, FAILED_THIRD_PAGE, { first: 7, last: 8 });

        expect(rows.map(({ failed }) => failed)).toEqual([false, true, false]);
    });
});
