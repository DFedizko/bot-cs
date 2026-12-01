import { describe, expect, it } from "bun:test";
import { createEditDraft } from "@/features/wanted-items/model/create-edit-draft";
import { wantedItemBuilder } from "../__builders__/wanted-item.builder";

const WEAR = { type: "IsWear", value: "Field-Tested" };

describe("createEditDraft", () => {
    it("Should prefill the item's max percentage", () => {
        const item = wantedItemBuilder({ maxFor: { type: "percentage", value: -5 } });

        expect(createEditDraft(item)).toMatchObject({ maxMode: "percentage", percentage: "-5", value: "" });
    });

    it("Should prefill the item's max value in whole coins", () => {
        const item = wantedItemBuilder({ maxFor: { type: "value", value: 19400 } });

        expect(createEditDraft(item)).toMatchObject({ maxMode: "value", value: "194" });
    });

    it("Should offer the default percentage when the max is a value", () => {
        const item = wantedItemBuilder({ maxFor: { type: "value", value: 19400 } });

        expect(createEditDraft(item).percentage).toBe("-3");
    });

    it("Should prefill the wear the item must have", () => {
        expect(createEditDraft(wantedItemBuilder({ criteria: [WEAR] })).wear).toBe("Field-Tested");
    });

    it("Should take any wear when the item asks for none", () => {
        expect(createEditDraft(wantedItemBuilder({ criteria: [] })).wear).toBeNull();
    });

    it("Should keep whether the bot bids on the item", () => {
        expect(createEditDraft(wantedItemBuilder({ enabled: false })).enabled).toBe(false);
    });
});
