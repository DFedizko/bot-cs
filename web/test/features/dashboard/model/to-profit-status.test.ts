import { describe, expect, it } from "bun:test";
import { toProfitStatus } from "@/features/dashboard/model/to-profit-status";

const SETTLED = { isPending: false, isError: false };

describe("toProfitStatus", () => {
    it.each([
        [
            "error",
            { profit: { isPending: false, isError: true }, summary: "ready", creditedTrades: 3, isPlaceholder: false },
        ],
        [
            "loading",
            { profit: { isPending: true, isError: false }, summary: "ready", creditedTrades: 3, isPlaceholder: false },
        ],
        ["loading", { profit: SETTLED, summary: "loading", creditedTrades: undefined, isPlaceholder: false }],
        ["loading", { profit: SETTLED, summary: "ready", creditedTrades: 0, isPlaceholder: true }],
        ["empty", { profit: SETTLED, summary: "ready", creditedTrades: 0, isPlaceholder: false }],
        ["ready", { profit: SETTLED, summary: "ready", creditedTrades: 3, isPlaceholder: true }],
        ["ready", { profit: SETTLED, summary: "error", creditedTrades: undefined, isPlaceholder: false }],
    ] as const)("Should be %s for %o", (status, state) => {
        expect(toProfitStatus(state)).toBe(status);
    });
});
