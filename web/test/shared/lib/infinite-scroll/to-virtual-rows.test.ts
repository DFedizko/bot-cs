import { describe, expect, it } from "bun:test";
import { toVirtualRows } from "@/shared/lib/infinite-scroll/to-virtual-rows";
import { infinitePageBuilder } from "./__builders__/infinite-page.builder";

const ROW_HEIGHT = 64;
const KEPT_PAGES = [infinitePageBuilder({ page: 2 })];

const slot = (index: number) => ({ index, start: index * ROW_HEIGHT, size: ROW_HEIGHT });

describe("toVirtualRows", () => {
    it("Should show the item of a row on a kept page", () => {
        const [row] = toVirtualRows([slot(3)], KEPT_PAGES);

        expect(row.item).toBe("Item 3");
    });

    it("Should keep the row's place in the whole list", () => {
        const [row] = toVirtualRows([slot(4)], KEPT_PAGES);

        expect(row).toMatchObject({ index: 4, start: 4 * ROW_HEIGHT, size: ROW_HEIGHT });
    });

    it("Should show a skeleton for a row of a page that isn't kept", () => {
        const [row] = toVirtualRows([slot(0)], KEPT_PAGES);

        expect(row.item).toBeNull();
    });
});
