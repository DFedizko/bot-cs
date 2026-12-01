import { describe, expect, it } from "bun:test";
import { findCatalogItem } from "@/features/wanted-items/model/find-catalog-item";
import { catalogPageBuilder } from "../__builders__/catalog-page.builder";

const KEPT_PAGES = [catalogPageBuilder({ page: 2 }), catalogPageBuilder({ page: 3 })];

describe("findCatalogItem", () => {
    it("Should find the item of a row on a kept page", () => {
        expect(findCatalogItem(KEPT_PAGES, 4)?.marketHashName).toBe("Item 4");
    });

    it("Should find the last item of the last kept page", () => {
        expect(findCatalogItem(KEPT_PAGES, 7)?.marketHashName).toBe("Item 7");
    });

    it("Should find nothing for a row of a page that isn't kept", () => {
        expect(findCatalogItem(KEPT_PAGES, 1)).toBeUndefined();
    });

    it("Should find nothing before any page arrives", () => {
        expect(findCatalogItem([], 0)).toBeUndefined();
    });
});
