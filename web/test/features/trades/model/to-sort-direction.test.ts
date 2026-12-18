import { describe, expect, it } from "bun:test";
import { DEFAULT_TRADES_SEARCH } from "@/features/trades/model/default-trades-search";
import { toSortDirection } from "@/features/trades/model/to-sort-direction";

describe("toSortDirection", () => {
    it.each([
        ["boughtAt", "desc", "descending"],
        ["boughtAt", "asc", "ascending"],
        ["return", "desc", "none"],
    ] as const)("Should describe column %s under order %s as %s", (field, order, direction) => {
        expect(toSortDirection({ ...DEFAULT_TRADES_SEARCH, order }, field)).toBe(direction);
    });
});
