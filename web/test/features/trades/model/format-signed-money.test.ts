import { describe, expect, it } from "bun:test";
import { formatSignedMoney } from "@/features/trades/model/format-signed-money";

describe("formatSignedMoney", () => {
    it("Should mark a gain with a plus", () => {
        expect(formatSignedMoney(1300, "COIN")).toEqual({ text: "+13.00", coin: true });
    });

    it("Should put the minus before the currency symbol", () => {
        expect(formatSignedMoney(-150, "USD")).toEqual({ text: "-$1.50", coin: false });
    });

    it("Should show no sign for nothing gained", () => {
        expect(formatSignedMoney(0, "EUR")).toEqual({ text: "€0.00", coin: false });
    });
});
