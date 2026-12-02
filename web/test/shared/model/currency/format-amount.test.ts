import { describe, expect, it } from "bun:test";
import { formatAmount } from "@/shared/model/currency/format-amount";

describe("formatAmount", () => {
    it.each([
        [3, "0.03"],
        [30, "0.30"],
        [300, "3.00"],
        [123456, "1,234.56"],
        [123456789012345, "1,234,567,890,123.45"],
    ])("Should show %p minor units as %p", (minorUnits, text) => {
        expect(formatAmount(minorUnits, "USD")).toBe(text);
    });

    it("Should show zero with its decimals", () => {
        expect(formatAmount(0, "EUR")).toBe("0.00");
    });

    it.each(["COIN", "USD", "EUR", "GBP"] as const)("Should show %p without its symbol", (currency) => {
        expect(formatAmount(1250, currency)).toBe("12.50");
    });

    it("Should show the largest amount exactly, cent by cent", () => {
        expect(formatAmount(999999999999999, "GBP")).toBe("9,999,999,999,999.99");
    });

    it("Should put the sign of a negative amount first", () => {
        expect(formatAmount(-505, "USD")).toBe("-5.05");
    });
});
