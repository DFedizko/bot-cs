import { describe, expect, it } from "bun:test";
import { readMinorUnits } from "@/shared/model/currency/read-minor-units";

const NOTHING = 0;
const SIXTEEN_DIGITS = "1234567890123456";
const FIFTEEN_DIGITS = "123456789012345";

describe("readMinorUnits", () => {
    it.each([
        ["3", 3],
        ["0.030", 30],
        ["0.300", 300],
    ])("Should fill %p from the right as %p minor units", (text, minorUnits) => {
        expect(readMinorUnits(text, NOTHING)).toBe(minorUnits);
    });

    it("Should drop the last digit when one is erased", () => {
        expect(readMinorUnits("3.0", 300)).toBe(30);
    });

    it("Should read nothing once every digit is erased", () => {
        expect(readMinorUnits("", 3)).toBe(NOTHING);
    });

    it.each([
        ["$1,234.56", 123456],
        ["€ 12.50 EUR", 1250],
        ["abc 7 x", 7],
        ["1.2.3,4", 1234],
        ["-500", 500],
        ["£ 1 000", 1000],
    ])("Should keep only the digits of %p", (text, minorUnits) => {
        expect(readMinorUnits(text, NOTHING)).toBe(minorUnits);
    });

    it("Should drop leading zeros", () => {
        expect(readMinorUnits("000042", NOTHING)).toBe(42);
    });

    it("Should read text without digits as nothing", () => {
        expect(readMinorUnits("abc", 99)).toBe(NOTHING);
    });

    it("Should accept the longest amount that stays a safe integer", () => {
        expect(readMinorUnits(FIFTEEN_DIGITS, NOTHING)).toBe(Number(FIFTEEN_DIGITS));
    });

    it("Should keep the previous amount when a digit would go past the longest amount", () => {
        expect(readMinorUnits(SIXTEEN_DIGITS, 42)).toBe(42);
    });

    it("Should keep the previous amount when a very long paste would go past it", () => {
        expect(readMinorUnits("9".repeat(400), 42)).toBe(42);
    });
});
