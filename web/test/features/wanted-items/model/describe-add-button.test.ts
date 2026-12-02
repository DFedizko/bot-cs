import { describe, expect, it } from "bun:test";
import { describeAddButton } from "@/features/wanted-items/model/describe-add-button";

describe("describeAddButton", () => {
    it("Should add one wanted item", () => {
        expect(describeAddButton(1)).toBe("Add wanted item");
    });

    it("Should say how many wanted items it adds", () => {
        expect(describeAddButton(3)).toBe("Add 3 wanted items");
    });
});
