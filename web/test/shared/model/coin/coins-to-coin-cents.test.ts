import { describe, expect, it } from "bun:test";
import { coinsToCoinCents } from "@/shared/model/coin/coins-to-coin-cents";

describe("coinsToCoinCents", () => {
    it("Should turn whole coins into coin cents", () => {
        expect(coinsToCoinCents(10)).toBe(1000);
    });
});
