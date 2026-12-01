import { describe, expect, it } from "bun:test";
import { createEditDraft } from "@/features/wanted-items/model/create-edit-draft";
import { toWantedItemChanges } from "@/features/wanted-items/model/to-wanted-item-changes";
import type { WantedItem } from "@/features/wanted-items/model/wanted-item";
import type { WantedItemDraft } from "@/features/wanted-items/model/wanted-item-draft";
import { wantedItemBuilder } from "../__builders__/wanted-item.builder";

const WEAR = { type: "IsWear", value: "Field-Tested" };
const OTHER = { type: "IsStickered", value: "true" };
const ITEM = wantedItemBuilder({ maxFor: { type: "value", value: 8750, currency: "EUR" }, criteria: [OTHER, WEAR] });

const edit = (item: WantedItem, changes: Partial<WantedItemDraft>) =>
    toWantedItemChanges(item, { ...createEditDraft(item, "COIN"), ...changes });

describe("toWantedItemChanges", () => {
    it("Should find no changes in an untouched draft", () => {
        expect(edit(ITEM, {})).toBeNull();
    });

    it("Should send only a new max value, in the minor units of its currency", () => {
        expect(edit(ITEM, { value: "90" })).toEqual({ maxFor: { type: "value", value: 9000, currency: "EUR" } });
    });

    it("Should send a switch to a max percentage", () => {
        expect(edit(ITEM, { maxMode: "percentage", percentage: "−4" })).toEqual({
            maxFor: { type: "percentage", value: -4 },
        });
    });

    it("Should find no change when the percentage is written another way", () => {
        const item = wantedItemBuilder({ maxFor: { type: "percentage", value: -3 } });

        expect(edit(item, { percentage: "−3" })).toBeNull();
    });

    it("Should send the criteria with the new wear, keeping the others", () => {
        expect(edit(ITEM, { wear: "Minimal Wear" })).toEqual({
            criteria: [OTHER, { type: "IsWear", value: "Minimal Wear" }],
        });
    });

    it("Should drop the wear criterion when any wear will do", () => {
        expect(edit(ITEM, { wear: null })).toEqual({ criteria: [OTHER] });
    });
});
