import { CoinCents } from "@/contexts/trade-records/domain/trade-record/coin-cents";
import { NegativeCentsError } from "@/contexts/trade-records/domain/trade-record/errors/negative-cents.error";

const FIELD = "sale price";
const CENTS = 1200;
const NOT_CENTS = [-1, 10.5, Number.NaN];

describe("CoinCents", () => {
    it.each([0, CENTS])("Should accept %p as an amount", (cents) => {
        expect(() => CoinCents.require(FIELD, cents)).not.toThrow();
    });

    it.each(NOT_CENTS)("Should refuse %p where the amount is required", (cents) => {
        expect(() => CoinCents.require(FIELD, cents)).toThrow(NegativeCentsError);
    });

    it("Should keep a known amount", () => {
        expect(CoinCents.knownOrNull(CENTS)).toBe(CENTS);
    });

    it.each([null, ...NOT_CENTS])("Should leave %p unknown where the amount is optional", (cents) => {
        expect(CoinCents.knownOrNull(cents)).toBeNull();
    });
});
