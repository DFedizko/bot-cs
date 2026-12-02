import { describe, expect, it } from "bun:test";
import { toCatalogRows } from "@/features/wanted-items/model/to-catalog-rows";
import { catalogItemBuilder } from "../__builders__/catalog-item.builder";

const ROW_HEIGHT = 64;
const ASIIMOV = catalogItemBuilder();

describe("toCatalogRows", () => {
    it("Should show a loaded row as its item's view", () => {
        const [row] = toCatalogRows([{ index: 0, start: 0, size: ROW_HEIGHT, item: ASIIMOV, failed: false }]);

        expect(row.item?.name).toBe(ASIIMOV.marketHashName);
    });

    it("Should keep a row that isn't loaded as a skeleton, in its place", () => {
        const [row] = toCatalogRows([
            { index: 30, start: 30 * ROW_HEIGHT, size: ROW_HEIGHT, item: null, failed: false },
        ]);

        expect(row).toEqual({ index: 30, start: 30 * ROW_HEIGHT, size: ROW_HEIGHT, item: null, failed: false });
    });
});
