import { describe, expect, it } from "bun:test";
import { toVersions } from "@/features/wanted-items/model/to-versions";
import { asiimovWearsBuilder } from "../__builders__/asiimov-wears.builder";
import { dopplerItemBuilder } from "../__builders__/doppler-item.builder";

const RUBY = dopplerItemBuilder("Ruby", "Factory New");
const SAPPHIRE = dopplerItemBuilder("Sapphire", "Factory New");

describe("toVersions", () => {
    it("Should give every phase of an item that has phases", () => {
        expect(toVersions({ items: [RUBY], phases: [RUBY, SAPPHIRE] })).toEqual([RUBY, SAPPHIRE]);
    });

    it("Should give the wears of an item without phases", () => {
        const items = asiimovWearsBuilder("Factory New", "Well-Worn");

        expect(toVersions({ items, phases: [] })).toEqual(items);
    });

    it("Should give nothing while the versions are unknown", () => {
        expect(toVersions(undefined)).toEqual([]);
    });
});
