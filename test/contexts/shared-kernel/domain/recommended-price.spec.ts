import { RecommendedPrice } from "@/contexts/shared-kernel/domain/recommended-price";

const PAID_CENTS = 1000;
const TRANSLATIONS = [
    { coins: 100, expected: 10000 },
    { coins: 1, expected: 100 },
    { coins: 10, expected: 1000 },
    { coins: 100.01, expected: null },
    { coins: 0.99, expected: null },
];
const NOT_AMOUNTS = [Number.NaN, Number.POSITIVE_INFINITY, -1, 1e-7, 1e21];

describe("RecommendedPrice", () => {
    it.each(TRANSLATIONS)("Should take $coins coins for an item paid 10 coins as $expected", (translation) => {
        const cents = RecommendedPrice.centsFromCoins(translation.coins, PAID_CENTS);

        expect(cents).toBe(translation.expected);
    });

    it("Should leave the recommended price unknown for an item paid nothing", () => {
        const cents = RecommendedPrice.centsFromCoins(1, 0);

        expect(cents).toBeNull();
    });

    it.each(NOT_AMOUNTS)("Should leave unknown a recommended price of %p coins", (coins) => {
        const cents = RecommendedPrice.centsFromCoins(coins, PAID_CENTS);

        expect(cents).toBeNull();
    });

    it("Should leave unknown a recommended price CSGOEmpire did not send", () => {
        const cents = RecommendedPrice.centsFromCoins(null, PAID_CENTS);

        expect(cents).toBeNull();
    });
});
