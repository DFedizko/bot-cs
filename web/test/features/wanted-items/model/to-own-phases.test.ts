import { describe, expect, it } from "bun:test";
import { toOwnPhases } from "@/features/wanted-items/model/to-own-phases";
import { catalogItemBuilder } from "../__builders__/catalog-item.builder";
import { dopplerItemBuilder } from "../__builders__/doppler-item.builder";

describe("toOwnPhases", () => {
    it("Should select the picked item's own phase", () => {
        expect(toOwnPhases(dopplerItemBuilder("Ruby", "Factory New"))).toEqual(["Ruby"]);
    });

    it("Should select no phase for an item without phases", () => {
        expect(toOwnPhases(catalogItemBuilder())).toEqual([]);
    });
});
