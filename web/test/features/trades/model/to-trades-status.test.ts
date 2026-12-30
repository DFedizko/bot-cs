import { describe, expect, it } from "bun:test";
import { DEFAULT_TRADES_SEARCH } from "@/features/trades/model/default-trades-search";
import { toTradesQuery } from "@/features/trades/model/to-trades-query";
import { toTradesStatus } from "@/features/trades/model/to-trades-status";

const ALL = toTradesQuery(DEFAULT_TRADES_SEARCH);
const FILTERED = toTradesQuery({ ...DEFAULT_TRADES_SEARCH, q: "howl" });
const SETTLED = { isPending: false, isError: false, isPlaceholderData: false };

describe("toTradesStatus", () => {
    it.each([
        [{ ...SETTLED, isError: true, total: undefined, query: ALL }, "error"],
        [{ ...SETTLED, isError: true, total: 3, query: ALL }, "ready"],
        [{ ...SETTLED, isPending: true, total: undefined, query: ALL }, "loading"],
        [{ ...SETTLED, total: 0, query: ALL }, "empty"],
        [{ ...SETTLED, total: 0, query: FILTERED }, "no-match"],
        [{ ...SETTLED, total: 3, query: FILTERED }, "ready"],
        [{ ...SETTLED, isPlaceholderData: true, total: 0, query: ALL }, "no-match"],
    ] as const)("Should read %p as %s", (state, status) => {
        expect(toTradesStatus(state)).toBe(status);
    });
});
