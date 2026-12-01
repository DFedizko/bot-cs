import { describe, expect, it } from "bun:test";
import { editMockWantedItem } from "@/shared/adapters/mock-bot-api/edit-mock-wanted-item";
import { mockWantedItemBuilder } from "./__builders__/mock-wanted-item.builder";

const WEAR = { type: "IsWear", value: "Minimal Wear" };

describe("editMockWantedItem", () => {
    it("Should store a new max percentage as text", () => {
        const edited = editMockWantedItem(mockWantedItemBuilder(), { maxFor: { type: "percentage", value: -5 } });

        expect(edited.maxFor).toEqual({ type: "percentage", value: "-5" });
    });

    it("Should keep the max when only the criteria change", () => {
        const item = mockWantedItemBuilder();

        expect(editMockWantedItem(item, { criteria: [WEAR] })).toEqual({ ...item, criteria: [WEAR] });
    });
});
