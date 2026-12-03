import { describe, expect, it } from "bun:test";
import { describeItemCaption } from "@/features/wanted-items/model/describe-item-caption";

describe("describeItemCaption", () => {
    it("Should join the rarity and the kind of item", () => {
        expect(describeItemCaption("Remarkable", "Sticker")).toBe("Remarkable · Sticker");
    });

    it("Should give only the kind of an item without rarity", () => {
        expect(describeItemCaption(null, "Key")).toBe("Key");
    });
});
