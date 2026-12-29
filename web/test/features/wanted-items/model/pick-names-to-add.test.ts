import { describe, expect, it } from "bun:test";
import { pickNamesToAdd } from "@/features/wanted-items/model/pick-names-to-add";
import { dopplerItemBuilder } from "../__builders__/doppler-item.builder";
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

    it("Should add each selected wear of each version offered", () => {
        const [first, second] = [
            dopplerItemBuilder("Phase 1", "Factory New"),
            dopplerItemBuilder("Ruby", "Factory New"),
        ];

        expect(pickNamesToAdd(first, [first, second], ["Factory New"])).toEqual([
            first.marketHashName,
            second.marketHashName,
        ]);
    });

    it("Should add the picked item's wear of each version offered when no wear is selected", () => {
        const [ruby, rubyMw] = [dopplerItemBuilder("Ruby", "Factory New"), dopplerItemBuilder("Ruby", "Minimal Wear")];

        expect(pickNamesToAdd(dopplerItemBuilder("Phase 1", "Minimal Wear"), [ruby, rubyMw], [])).toEqual([
            rubyMw.marketHashName,
        ]);
    });

    it("Should add nothing when the selected wear doesn't exist in the versions offered", () => {
        const ruby = dopplerItemBuilder("Ruby", "Factory New");

        expect(pickNamesToAdd(ruby, [ruby], ["Minimal Wear"])).toEqual([]);
    });

    it("Should add the picked item while the wears are unknown", () => {
        expect(pickNamesToAdd(PICKED_ITEM, [], ["Field-Tested", "Well-Worn"])).toEqual([PICKED_ITEM.marketHashName]);
    });
});
