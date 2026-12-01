import { describe, expect, it } from "bun:test";
import { coinCentsToWholeCoins } from "@/shared/model/coin/coin-cents-to-whole-coins";

describe("coinCentsToWholeCoins", () => {
    it("Should turn coin cents into whole coins", () => {
        expect(coinCentsToWholeCoins(19400)).toBe(194);
    });

    it("Should round a part coin to the nearest whole coin", () => {
        expect(coinCentsToWholeCoins(8750)).toBe(88);
    });
});
