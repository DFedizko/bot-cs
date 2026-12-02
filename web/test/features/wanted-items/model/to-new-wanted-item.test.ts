import { describe, expect, it } from "bun:test";
import { toNewWantedItem } from "@/features/wanted-items/model/to-new-wanted-item";
import { wantedItemDraftBuilder } from "../__builders__/wanted-item-draft.builder";

const NAME = "AWP | Asiimov (Field-Tested)";

describe("toNewWantedItem", () => {
    it("Should send a percentage max as a number", () => {
        const draft = wantedItemDraftBuilder({ percentage: "−3" });

        expect(toNewWantedItem(NAME, draft).maxFor).toEqual({ type: "percentage", value: -3 });
    });

    it("Should send a max value in coin cents exactly as typed", () => {
        const draft = wantedItemDraftBuilder({ maxMode: "value", value: 1000 });

        expect(toNewWantedItem(NAME, draft).maxFor).toEqual({ type: "value", value: 1000, currency: "COIN" });
    });

    it("Should send a max value in the minor units of the draft's currency", () => {
        const draft = wantedItemDraftBuilder({ maxMode: "value", value: 1000, currency: "USD" });

        expect(toNewWantedItem(NAME, draft).maxFor).toEqual({ type: "value", value: 1000, currency: "USD" });
    });

    it("Should send the item by its name, which holds its wear", () => {
        expect(toNewWantedItem(NAME, wantedItemDraftBuilder())).not.toHaveProperty("criteria");
    });

    it("Should keep whether the bot starts bidding", () => {
        expect(toNewWantedItem(NAME, wantedItemDraftBuilder({ enabled: false })).enabled).toBe(false);
    });
});
