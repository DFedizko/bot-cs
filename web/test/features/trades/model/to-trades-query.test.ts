import { describe, expect, it } from "bun:test";
import { DEFAULT_TRADES_SEARCH } from "@/features/trades/model/default-trades-search";
import { toTradesQuery } from "@/features/trades/model/to-trades-query";

describe("toTradesQuery", () => {
    it("Should ask for every status and origin, newest first, with no search", () => {
        expect(toTradesQuery(DEFAULT_TRADES_SEARCH)).toEqual({
            page: 1,
            pageSize: 20,
            sort: "boughtAt",
            order: "desc",
            status: undefined,
            origin: undefined,
            search: undefined,
        });
    });

    it("Should send the chosen filters and the trimmed search", () => {
        const query = toTradesQuery({ ...DEFAULT_TRADES_SEARCH, status: "sold", origin: "bot", q: "  howl " });

        expect(query).toMatchObject({ status: "sold", origin: "bot", search: "howl" });
    });
});
