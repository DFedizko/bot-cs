import { MAX_PAGE_SIZE } from "@/packages/building-blocks/pagination";
import { searchCatalogItemsSchema } from "@/contexts/catalog/external/validation/search-catalog-items.schema";

describe("searchCatalogItemsSchema", () => {
    it("Should read the text, the page and the page size", () => {
        const input = searchCatalogItemsSchema.parse({ q: "awp asii", page: "3", pageSize: "5" });

        expect(input).toEqual({ q: "awp asii", page: 3, pageSize: 5 });
    });

    it("Should trim the text", () => {
        const input = searchCatalogItemsSchema.parse({ q: "  awp  " });

        expect(input).toEqual({ q: "awp" });
    });

    it("Should accept a text of two characters", () => {
        const result = searchCatalogItemsSchema.safeParse({ q: "ak" });

        expect(result.success).toBe(true);
    });

    it("Should accept the max page size", () => {
        const result = searchCatalogItemsSchema.safeParse({ q: "ak", pageSize: String(MAX_PAGE_SIZE) });

        expect(result.success).toBe(true);
    });

    it.each([
        ["no text", {}],
        ["a text shorter than two characters after trimming", { q: " a " }],
        ["a page of zero", { q: "ak", page: "0" }],
        ["a page that is not a whole number", { q: "ak", page: "1.5" }],
        ["a page size of zero", { q: "ak", pageSize: "0" }],
        ["a page size above the max", { q: "ak", pageSize: String(MAX_PAGE_SIZE + 1) }],
        ["a negative page size", { q: "ak", pageSize: "-1" }],
    ])("Should reject %s", (_case, query) => {
        const result = searchCatalogItemsSchema.safeParse(query);

        expect(result.success).toBe(false);
    });
});
