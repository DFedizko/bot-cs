import { describe, expect, it } from "bun:test";
import { parseWholeCoins } from "@/shared/model/coin/parse-whole-coins";

describe("parseWholeCoins", () => {
    it("Should read a whole number of coins", () => {
        expect(parseWholeCoins(" 10 ")).toBe(10);
    });

    it.each(["", "0", "-5", "2.5", "ten", "1000001"])("Should refuse %p", (text) => {
        expect(parseWholeCoins(text)).toBeNull();
    });
});
