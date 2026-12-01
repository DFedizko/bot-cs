import { describe, expect, it } from "bun:test";
import { nextCatalogPage } from "@/features/wanted-items/model/next-catalog-page";
import { catalogPageBuilder } from "../__builders__/catalog-page.builder";

describe("nextCatalogPage", () => {
    it("Should follow a page that leaves matches unread", () => {
        expect(nextCatalogPage(catalogPageBuilder({ page: 2, pageSize: 3, total: 8 }))).toBe(3);
    });

    it("Should stop after the page that holds the last match", () => {
        expect(nextCatalogPage(catalogPageBuilder({ page: 3, pageSize: 3, total: 8 }))).toBeUndefined();
    });

    it("Should stop after a page that ends exactly on the last match", () => {
        expect(nextCatalogPage(catalogPageBuilder({ page: 2, pageSize: 4, total: 8 }))).toBeUndefined();
    });
});
