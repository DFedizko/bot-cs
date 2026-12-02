import { describe, expect, it } from "bun:test";
import { CURRENCY_CHOICES } from "@/features/currency/model/currency-choices";

describe("CURRENCY_CHOICES", () => {
    it("Should name each currency with its symbol, and coins on their own", () => {
        expect(CURRENCY_CHOICES).toEqual([
            { value: "COIN", label: "Coins" },
            { value: "USD", label: "US dollars ($)" },
            { value: "EUR", label: "Euros (€)" },
            { value: "GBP", label: "British pounds (£)" },
        ]);
    });
});
