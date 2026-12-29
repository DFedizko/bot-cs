import { describe, expect, it } from "bun:test";
import { DEFAULT_TRADES_SEARCH } from "@/features/trades/model/default-trades-search";
import { validateTradesSearch } from "@/features/trades/model/validate-trades-search";

describe("validateTradesSearch", () => {
    it("Should fall back to the defaults when nothing is given", () => {
        expect(validateTradesSearch({})).toEqual(DEFAULT_TRADES_SEARCH);
    });

    it("Should keep the filters, sort and page a link carries", () => {
        const search = validateTradesSearch({
            status: "listed",
            origin: "manual",
            q: "redline",
            sort: "return",
            order: "asc",
            page: "2",
            pageSize: "50",
        });

        expect(search).toEqual({
            status: "listed",
            origin: "manual",
            q: "redline",
            sort: "return",
            order: "asc",
            page: 2,
            pageSize: 50,
        });
    });

    it("Should fall back to the default sort when an old link sorts by the former name of % off", () => {
        const search = validateTradesSearch({ sort: "aboveRecommended", order: "asc" });

        expect(search).toEqual({ ...DEFAULT_TRADES_SEARCH, order: "asc" });
    });

    it("Should replace values it doesn't know with the defaults", () => {
        const search = validateTradesSearch({
            status: "lost",
            origin: "stolen",
            q: 42,
            sort: "name",
            order: "up",
            page: "-1",
            pageSize: "7",
        });

        expect(search).toEqual(DEFAULT_TRADES_SEARCH);
    });
});
