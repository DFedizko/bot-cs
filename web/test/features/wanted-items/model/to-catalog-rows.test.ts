import { describe, expect, it } from "bun:test";
import { toCatalogRows } from "@/features/wanted-items/model/to-catalog-rows";
import type { WantedItem } from "@/features/wanted-items/model/wanted-item";
import { catalogItemBuilder } from "../__builders__/catalog-item.builder";
import { wantedItemBuilder } from "../__builders__/wanted-item.builder";

const ROW_HEIGHT = 64;
const ASIIMOV = catalogItemBuilder();
const NOTHING_ADDED: Array<WantedItem> = [];

describe("toCatalogRows", () => {
    it("Should show a loaded row as its item's view", () => {
        const [row] = toCatalogRows(
            [{ index: 0, start: 0, size: ROW_HEIGHT, item: ASIIMOV, failed: false }],
            NOTHING_ADDED,
        );

        expect(row.item?.name).toBe(ASIIMOV.marketHashName);
    });

    it("Should keep a row that isn't loaded as a skeleton, in its place", () => {
        const [row] = toCatalogRows(
            [{ index: 30, start: 30 * ROW_HEIGHT, size: ROW_HEIGHT, item: null, failed: false }],
            NOTHING_ADDED,
        );

        expect(row).toEqual({ index: 30, start: 30 * ROW_HEIGHT, size: ROW_HEIGHT, item: null, failed: false });
    });

    it("Should mark only the row of an added item", () => {
        const other = catalogItemBuilder({ marketHashName: "AWP | Fade (Factory New)" });
        const slots = [ASIIMOV, other].map((item, index) => ({
            index,
            start: index * ROW_HEIGHT,
            size: ROW_HEIGHT,
            item,
            failed: false,
        }));

        const rows = toCatalogRows(slots, [wantedItemBuilder({ name: ASIIMOV.marketHashName, enabled: false })]);

        expect(rows.map(({ item }) => item?.added?.paused)).toEqual([true, undefined]);
    });
});
