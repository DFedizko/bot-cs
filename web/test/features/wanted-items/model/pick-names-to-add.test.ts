import { describe, expect, it } from "bun:test";
import { pickNamesToAdd } from "@/features/wanted-items/model/pick-names-to-add";
import { asiimovIn, asiimovWearsBuilder } from "../__builders__/asiimov-wears.builder";

const PICKED_ITEM = asiimovIn("Field-Tested");
const WEARS = asiimovWearsBuilder("Factory New", "Field-Tested", "Well-Worn");

describe("pickNamesToAdd", () => {
    it("Should add the market name of each selected wear", () => {
        expect(pickNamesToAdd(PICKED_ITEM, WEARS, ["Well-Worn", "Factory New"])).toEqual([
            "AWP | Asiimov (Factory New)",
            "AWP | Asiimov (Well-Worn)",
        ]);
    });

    it("Should add the picked item when no wear is selected", () => {
        expect(pickNamesToAdd(PICKED_ITEM, WEARS, [])).toEqual([PICKED_ITEM.marketHashName]);
    });

    it("Should add the picked item while the wears are unknown", () => {
        expect(pickNamesToAdd(PICKED_ITEM, [], ["Field-Tested", "Well-Worn"])).toEqual([PICKED_ITEM.marketHashName]);
    });
});
