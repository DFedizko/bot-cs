import { describe, expect, it } from "bun:test";
import { isCurrency } from "@/shared/model/currency/is-currency";

describe("isCurrency", () => {
    it.each(["COIN", "USD", "EUR", "GBP"])("Should accept %p", (value) => {
        expect(isCurrency(value)).toBe(true);
    });

    it.each(["usd", "BRL", "", null, 3])("Should refuse %p", (value) => {
        expect(isCurrency(value)).toBe(false);
    });
});
