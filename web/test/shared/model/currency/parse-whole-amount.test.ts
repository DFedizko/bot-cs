import { describe, expect, it } from "bun:test";
import { parseWholeAmount } from "@/shared/model/currency/parse-whole-amount";

describe("parseWholeAmount", () => {
    it("Should read a whole amount", () => {
        expect(parseWholeAmount(" 10 ")).toBe(10);
    });

    it.each(["", "0", "-5", "2.5", "ten", "1000001"])("Should refuse %p", (text) => {
        expect(parseWholeAmount(text)).toBeNull();
    });
});
