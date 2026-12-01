import { describe, expect, it } from "bun:test";
import { coinCentsToWholeCoins } from "@/shared/model/coin/coin-cents-to-whole-coins";

describe("coinCentsToWholeCoins", () => {
    it("Should turn coin cents into whole coins", () => {
        expect(coinCentsToWholeCoins(19400)).toBe(194);
    });

    it("Should round a part coin up", () => {
        expect(coinCentsToWholeCoins(8710)).toBe(88);
    });

    it("Should keep a tiny amount above zero", () => {
        expect(coinCentsToWholeCoins(49)).toBe(1);
    });
});
