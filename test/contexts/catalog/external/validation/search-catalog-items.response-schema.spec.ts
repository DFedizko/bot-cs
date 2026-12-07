import { RARITY_ORDER } from "@/contexts/shared-kernel/domain/rarity-order";
import { ItemType } from "@/contexts/shared-kernel/domain/item-type";
import { searchCatalogItemsResponseSchema } from "@/contexts/catalog/external/validation/search-catalog-items.response-schema";
import { CATALOG_ITEMS_FOUND } from "@/contexts/catalog/infrastructure/docs/search-catalog-items.route-doc";
import { STICKER_ITEM_EXAMPLE } from "@/contexts/catalog/infrastructure/docs/catalog-item.example";

const [ITEM] = CATALOG_ITEMS_FOUND.items;

describe("searchCatalogItemsResponseSchema", () => {
    it("Should accept the documented example", () => {
        const result = searchCatalogItemsResponseSchema.safeParse(CATALOG_ITEMS_FOUND);

        expect(result.success).toBe(true);
    });

    it("Should refuse an answer without the number of matches", () => {
        const withoutTotal = {
            items: CATALOG_ITEMS_FOUND.items,
            page: CATALOG_ITEMS_FOUND.page,
            pageSize: CATALOG_ITEMS_FOUND.pageSize,
        };

        const result = searchCatalogItemsResponseSchema.safeParse(withoutTotal);

        expect(result.success).toBe(false);
    });

    it("Should accept an item that is not a skin, without weapon, skin, wear, StatTrak or Souvenir", () => {
        const result = searchCatalogItemsResponseSchema.safeParse({
            ...CATALOG_ITEMS_FOUND,
            items: [STICKER_ITEM_EXAMPLE],
        });

        expect(result.success).toBe(true);
    });

    it.each(Object.values(ItemType))("Should accept the item type %s", (type) => {
        const result = searchCatalogItemsResponseSchema.safeParse({
            ...CATALOG_ITEMS_FOUND,
            items: [{ ...ITEM, type }],
        });

        expect(result.success).toBe(true);
    });

    it("Should reject an item type CS2 doesn't have", () => {
        const result = searchCatalogItemsResponseSchema.safeParse({
            ...CATALOG_ITEMS_FOUND,
            items: [{ ...ITEM, type: "Weapon" }],
        });

        expect(result.success).toBe(false);
    });

    it("Should accept an item without rarity", () => {
        const result = searchCatalogItemsResponseSchema.safeParse({
            ...CATALOG_ITEMS_FOUND,
            items: [{ ...ITEM, rarity: null }],
        });

        expect(result.success).toBe(true);
    });

    it.each([...RARITY_ORDER])("Should accept the official rarity %s", (rarity) => {
        const result = searchCatalogItemsResponseSchema.safeParse({
            ...CATALOG_ITEMS_FOUND,
            items: [{ ...ITEM, rarity }],
        });

        expect(result.success).toBe(true);
    });

    it("Should reject a rarity outside the official CS2 names", () => {
        const result = searchCatalogItemsResponseSchema.safeParse({
            ...CATALOG_ITEMS_FOUND,
            items: [{ ...ITEM, rarity: "covert" }],
        });

        expect(result.success).toBe(false);
    });
});
