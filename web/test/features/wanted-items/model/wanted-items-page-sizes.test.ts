import { describe, expect, it } from "bun:test";
import { WANTED_ITEMS_PAGE_SIZES } from "@/features/wanted-items/model/wanted-items-page-sizes";

const COLUMN_COUNTS = [2, 3, 4, 6, 8];

describe("WANTED_ITEMS_PAGE_SIZES", () => {
    it.each(COLUMN_COUNTS)("Should fill every row of %p columns", (columns) => {
        expect(WANTED_ITEMS_PAGE_SIZES.map((pageSize) => pageSize % columns)).toEqual([0, 0, 0]);
    });
});
