import { describe, expect, it } from "bun:test";
import { toCatalogRows } from "@/features/wanted-items/model/to-catalog-rows";
import { catalogPageBuilder } from "../__builders__/catalog-page.builder";

const ROW_HEIGHT = 64;
const KEPT_PAGES = [catalogPageBuilder({ page: 2 })];

const slot = (index: number) => ({ index, start: index * ROW_HEIGHT, size: ROW_HEIGHT });

describe("toCatalogRows", () => {
    it("Should show the item of a row on a kept page", () => {
        const [row] = toCatalogRows([slot(3)], KEPT_PAGES);

        expect(row.item?.name).toBe("Item 3");
    });

    it("Should keep the row's place in the whole list", () => {
        const [row] = toCatalogRows([slot(4)], KEPT_PAGES);

        expect(row).toMatchObject({ index: 4, start: 4 * ROW_HEIGHT, size: ROW_HEIGHT });
    });

    it("Should show a skeleton for a row of a page that isn't kept", () => {
        const [row] = toCatalogRows([slot(0)], KEPT_PAGES);

        expect(row.item).toBeNull();
    });
});
