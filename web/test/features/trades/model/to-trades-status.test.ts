import { describe, expect, it } from "bun:test";
import { DEFAULT_TRADES_SEARCH } from "@/features/trades/model/default-trades-search";
import { toTradesStatus } from "@/features/trades/model/to-trades-status";

const FILTERED = { ...DEFAULT_TRADES_SEARCH, q: "howl" };

describe("toTradesStatus", () => {
    it.each([
        [{ isPending: false, isError: true, total: undefined, search: DEFAULT_TRADES_SEARCH }, "error"],
        [{ isPending: true, isError: false, total: undefined, search: DEFAULT_TRADES_SEARCH }, "loading"],
        [{ isPending: false, isError: false, total: 0, search: DEFAULT_TRADES_SEARCH }, "empty"],
        [{ isPending: false, isError: false, total: 0, search: FILTERED }, "no-match"],
        [{ isPending: false, isError: false, total: 3, search: FILTERED }, "ready"],
    ] as const)("Should read %p as %s", (state, status) => {
        expect(toTradesStatus(state)).toBe(status);
    });
});
