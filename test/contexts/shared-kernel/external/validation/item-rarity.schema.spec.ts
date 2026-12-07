import { describe, expect, it } from "bun:test";
import { RARITY_ORDER } from "@/contexts/shared-kernel/domain/rarity-order";
import { itemRaritySchema } from "@/contexts/shared-kernel/external/validation/item-rarity.schema";

describe("itemRaritySchema", () => {
    it.each(RARITY_ORDER.map((rarity) => [rarity]))("Should accept the %s rarity", (rarity) => {
        expect(itemRaritySchema.parse(rarity)).toBe(rarity);
    });

    it("Should reject a rarity CS2 doesn't have", () => {
        expect(itemRaritySchema.safeParse("Legendary").success).toBe(false);
    });
});
