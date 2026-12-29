import { CsgRecommendedPrice } from "@/contexts/trading/deposit/infrastructure/csg-recommended-price";

const CENTS = 2951;
const NOT_CENTS = [undefined, null, "2951", Number.NaN, Number.POSITIVE_INFINITY, -1, 0, 29.51];

describe("CsgRecommendedPrice", () => {
    it("Should keep the coin cents of a deposit's suggested price as they are", () => {
        expect(CsgRecommendedPrice.centsOf(CENTS)).toBe(CENTS);
    });

    it.each(NOT_CENTS)("Should leave unknown a suggested price of %p", (suggested) => {
        expect(CsgRecommendedPrice.centsOf(suggested)).toBeNull();
    });
});
