import { RecommendedPriceTranslator } from "@/contexts/delivery/infrastructure/http/csgoempire/recommended-price.translator";
import type { DecimalCoins } from "@/contexts/delivery/infrastructure/http/csgoempire/types/decimal-coins";

const PAID_CENTS = 1000;
const TRANSLATIONS = [
    { coins: 100 as DecimalCoins, expected: 10000 },
    { coins: 1 as DecimalCoins, expected: 100 },
    { coins: 100.01 as DecimalCoins, expected: null },
    { coins: 0.99 as DecimalCoins, expected: null },
    { coins: 10 as DecimalCoins, expected: 1000 },
];

describe("RecommendedPriceTranslator", () => {
    it.each(TRANSLATIONS)("Should translate $coins coins for an item paid 10 coins to $expected", (translation) => {
        const cents = new RecommendedPriceTranslator().centsOf(translation.coins, PAID_CENTS);

        expect(cents).toBe(translation.expected);
    });

    it("Should leave the recommended price unknown for an item paid nothing", () => {
        const cents = new RecommendedPriceTranslator().centsOf(1 as DecimalCoins, 0);

        expect(cents).toBeNull();
    });
});
