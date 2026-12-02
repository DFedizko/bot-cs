import { describe, expect, it } from "bun:test";
import { editMockWantedItem } from "@/shared/adapters/mock-bot-api/edit-mock-wanted-item";
import { mockWantedItemBuilder } from "./__builders__/mock-wanted-item.builder";

describe("editMockWantedItem", () => {
    it("Should store a new max percentage as text", () => {
        const edited = editMockWantedItem(mockWantedItemBuilder(), { maxFor: { type: "percentage", value: -5 } });

        expect(edited.maxFor).toEqual({ type: "percentage", value: "-5" });
    });

    it("Should keep the rest of the item", () => {
        const item = mockWantedItemBuilder();

        const edited = editMockWantedItem(item, { maxFor: { type: "percentage", value: -5 } });

        expect({ ...edited, maxFor: item.maxFor }).toEqual(item);
    });
});
