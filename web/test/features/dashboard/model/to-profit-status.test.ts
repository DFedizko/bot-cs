import { describe, expect, it } from "bun:test";
import { toProfitStatus } from "@/features/dashboard/model/to-profit-status";

const SETTLED = { isPending: false, isError: false };

describe("toProfitStatus", () => {
    it.each([
        ["error", { profit: { isPending: false, isError: true }, summary: "ready", creditedTrades: 3 }],
        ["loading", { profit: { isPending: true, isError: false }, summary: "ready", creditedTrades: 3 }],
        ["loading", { profit: SETTLED, summary: "loading", creditedTrades: undefined }],
        ["empty", { profit: SETTLED, summary: "ready", creditedTrades: 0 }],
        ["ready", { profit: SETTLED, summary: "ready", creditedTrades: 3 }],
        ["ready", { profit: SETTLED, summary: "error", creditedTrades: undefined }],
    ] as const)("Should be %s for %o", (status, state) => {
        expect(toProfitStatus(state)).toBe(status);
    });
});
