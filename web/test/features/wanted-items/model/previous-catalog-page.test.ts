import { describe, expect, it } from "bun:test";
import { previousCatalogPage } from "@/features/wanted-items/model/previous-catalog-page";
import { catalogPageBuilder } from "../__builders__/catalog-page.builder";

describe("previousCatalogPage", () => {
    it("Should come before a later page", () => {
        expect(previousCatalogPage(catalogPageBuilder({ page: 3 }))).toBe(2);
    });

    it("Should have nothing before the first page", () => {
        expect(previousCatalogPage(catalogPageBuilder({ page: 1 }))).toBeUndefined();
    });
});
