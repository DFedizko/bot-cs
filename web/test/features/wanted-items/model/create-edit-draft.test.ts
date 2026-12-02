import { describe, expect, it } from "bun:test";
import { createEditDraft } from "@/features/wanted-items/model/create-edit-draft";
import { wantedItemBuilder } from "../__builders__/wanted-item.builder";

const WEAR = { type: "IsWear", value: "Field-Tested" };

describe("createEditDraft", () => {
    it("Should prefill the item's max percentage", () => {
        const item = wantedItemBuilder({ maxFor: { type: "percentage", value: -5 } });

        expect(createEditDraft(item, "COIN")).toMatchObject({ maxMode: "percentage", percentage: "-5", value: 0 });
    });

    it("Should prefill the item's max value exactly, in the minor units of its currency", () => {
        const item = wantedItemBuilder({ maxFor: { type: "value", value: 11917, currency: "USD" } });

        expect(createEditDraft(item, "EUR")).toMatchObject({ maxMode: "value", value: 11917, currency: "USD" });
    });

    it("Should take the chosen currency when the max is a percentage", () => {
        const item = wantedItemBuilder({ maxFor: { type: "percentage", value: -5 } });

        expect(createEditDraft(item, "GBP").currency).toBe("GBP");
    });

    it("Should offer the default percentage when the max is a value", () => {
        const item = wantedItemBuilder({ maxFor: { type: "value", value: 19400, currency: "COIN" } });

        expect(createEditDraft(item, "COIN").percentage).toBe("-3");
    });

    it("Should prefill the wear the item must have", () => {
        expect(createEditDraft(wantedItemBuilder({ criteria: [WEAR] }), "COIN").wear).toBe("Field-Tested");
    });

    it("Should take any wear when the item asks for none", () => {
        expect(createEditDraft(wantedItemBuilder({ criteria: [] }), "COIN").wear).toBeNull();
    });

    it("Should keep whether the bot bids on the item", () => {
        expect(createEditDraft(wantedItemBuilder({ enabled: false }), "COIN").enabled).toBe(false);
    });
});
