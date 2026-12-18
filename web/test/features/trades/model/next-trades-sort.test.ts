import { describe, expect, it } from "bun:test";
import { DEFAULT_TRADES_SEARCH } from "@/features/trades/model/default-trades-search";
import { nextTradesSort } from "@/features/trades/model/next-trades-sort";

describe("nextTradesSort", () => {
    it("Should sort a new column highest first", () => {
        expect(nextTradesSort(DEFAULT_TRADES_SEARCH, "return")).toEqual({ sort: "return", order: "desc" });
    });

    it("Should flip the order of the column already sorted", () => {
        expect(nextTradesSort(DEFAULT_TRADES_SEARCH, "boughtAt")).toEqual({ sort: "boughtAt", order: "asc" });
    });
});
