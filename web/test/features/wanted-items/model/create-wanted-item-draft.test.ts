import { describe, expect, it } from "bun:test";
import { createWantedItemDraft } from "@/features/wanted-items/model/create-wanted-item-draft";
import { catalogItemBuilder } from "../__builders__/catalog-item.builder";

describe("createWantedItemDraft", () => {
    it("Should start at 6% below the recommended price, enabled and in the chosen currency", () => {
        expect(createWantedItemDraft(catalogItemBuilder({ wear: "Minimal Wear" }), "USD")).toEqual({
            maxMode: "percentage",
            percentage: "-6",
            value: 0,
            enabled: true,
            currency: "USD",
        });
    });
});
