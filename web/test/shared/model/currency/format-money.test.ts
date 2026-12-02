import { describe, expect, it } from "bun:test";
import { formatMoney } from "@/shared/model/currency/format-money";

describe("formatMoney", () => {
    it("Should show coin cents as coins with two decimals and grouped thousands", () => {
        expect(formatMoney(1248036, "COIN")).toEqual({ text: "12,480.36", coin: true });
    });

    it("Should keep the cents of a round amount", () => {
        expect(formatMoney(86500, "COIN")).toEqual({ text: "865.00", coin: true });
    });

    it.each([
        ["USD", "$1,234.56"],
        ["EUR", "€1,234.56"],
        ["GBP", "£1,234.56"],
    ] as const)("Should show %p cents with its symbol", (currency, text) => {
        expect(formatMoney(123456, currency)).toEqual({ text, coin: false });
    });

    it.each([
        ["COIN", "0.00"],
        ["USD", "$0.00"],
    ] as const)("Should show a zero %p amount in full", (currency, text) => {
        expect(formatMoney(0, currency).text).toBe(text);
    });
});
