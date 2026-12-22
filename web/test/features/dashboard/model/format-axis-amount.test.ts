import { describe, expect, it } from "bun:test";
import { formatAxisAmount } from "@/features/dashboard/model/format-axis-amount";

describe("formatAxisAmount", () => {
    it.each([
        [25_000, "USD", "$25K"],
        [1_500, "EUR", "€1.5K"],
        [0, "GBP", "£0"],
        [-300, "USD", "-$300"],
        [75_000, "COIN", "75K"],
        [-15, "COIN", "-15"],
    ] as const)("Should write %d %s on the axis as %s", (value, currency, text) => {
        expect(formatAxisAmount(value, currency)).toBe(text);
    });
});
