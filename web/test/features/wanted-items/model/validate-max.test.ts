import { describe, expect, it } from "bun:test";
import { validateMax } from "@/features/wanted-items/model/validate-max";
import { wantedItemDraftBuilder } from "../__builders__/wanted-item-draft.builder";

const percentage = (value: string) => validateMax(wantedItemDraftBuilder({ maxMode: "percentage", percentage: value }));
const amount = (value: number) => validateMax(wantedItemDraftBuilder({ maxMode: "value", value }));

describe("validateMax", () => {
    it.each(["-3", "−3", "0", "+2", "2.5"])("Should accept %s as a percentage", (value) => {
        expect(percentage(value)).toBeNull();
    });

    it.each(["", "a lot", "-", "3%"])("Should ask for a number when the percentage is %p", (value) => {
        expect(percentage(value)).toBe("Enter a percentage, like −3");
    });

    it("Should refuse a percentage that pays nothing", () => {
        expect(percentage("-100")).toBe("The max must be above −100%");
    });

    it("Should refuse a percentage too high to be a max", () => {
        expect(percentage("1001")).toBe("The max must be at most +1000%");
    });

    it.each([1, 300, 999999999999999])("Should accept an amount of %p minor units", (value) => {
        expect(amount(value)).toBeNull();
    });

    it.each([0, -5])("Should ask for an amount above zero when the value is %p", (value) => {
        expect(amount(value)).toBe("Enter an amount above zero");
    });
});
