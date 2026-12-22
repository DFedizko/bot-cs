import { describe, expect, it } from "bun:test";
import { describeCatalogResult } from "@/features/wanted-items/model/describe-catalog-result";
import type { MaxFor } from "@/features/wanted-items/model/max-for";
import { toAddedMark } from "@/features/wanted-items/model/to-added-mark";
import { wantedItemBuilder } from "../__builders__/wanted-item.builder";

const NAME = "AWP | Asiimov (Field-Tested)";
const PERCENTAGE: MaxFor = { type: "percentage", value: -6 };
const COINS: MaxFor = { type: "value", value: 8750, currency: "COIN" };
const DOLLARS: MaxFor = { type: "value", value: 8750, currency: "USD" };

describe("describeCatalogResult", () => {
    it("Should be the item's name alone when it isn't added", () => {
        expect(describeCatalogResult(NAME, null)).toBe(NAME);
    });

    it.each([
        [PERCENTAGE, true, `${NAME}, added, max −6%`],
        [PERCENTAGE, false, `${NAME}, added, paused, max −6%`],
        [COINS, true, `${NAME}, added, max 87.50 coins`],
        [DOLLARS, true, `${NAME}, added, max $87.50`],
    ])("Should say the item with max %p and enabled %p is added", (maxFor, enabled, expected) => {
        expect(describeCatalogResult(NAME, toAddedMark(wantedItemBuilder({ maxFor, enabled })))).toBe(expected);
    });
});
