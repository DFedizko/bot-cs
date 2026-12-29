import { itemWearsResponseSchema } from "@/contexts/catalog/external/validation/list-catalog-item-wears.response-schema";
import { CATALOG_ITEM_WEARS_FOUND } from "@/contexts/catalog/infrastructure/docs/list-catalog-item-wears.route-doc";

describe("itemWearsResponseSchema", () => {
    it("Should accept the documented example", () => {
        const result = itemWearsResponseSchema.safeParse(CATALOG_ITEM_WEARS_FOUND);

        expect(result.success).toBe(true);
    });

    it("Should accept an item without other wears", () => {
        const result = itemWearsResponseSchema.safeParse({ items: [], phases: [] });

        expect(result.success).toBe(true);
    });

    it("Should refuse a bare list of items", () => {
        const result = itemWearsResponseSchema.safeParse(CATALOG_ITEM_WEARS_FOUND.items);

        expect(result.success).toBe(false);
    });
});
