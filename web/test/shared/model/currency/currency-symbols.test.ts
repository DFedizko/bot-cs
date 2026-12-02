import { describe, expect, it } from "bun:test";
import { CURRENCY_SYMBOLS } from "@/shared/model/currency/currency-symbols";

describe("CURRENCY_SYMBOLS", () => {
    it("Should give each currency its symbol, and coins none so the coin mark shows", () => {
        expect(CURRENCY_SYMBOLS).toEqual({ COIN: null, USD: "$", EUR: "€", GBP: "£" });
    });
});
