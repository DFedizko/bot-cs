import { Money } from "@/packages/domain-primitives/money";
import { COIN } from "@/contexts/shared-kernel/domain/currencies";

export class RecommendedPriceTranslator {
    static readonly MAX_PRICE_RATIO = 10;
    static readonly MIN_PRICE_RATIO = 1 / RecommendedPriceTranslator.MAX_PRICE_RATIO;

    centsOf(suggestedCoins: number, paidCents: number): number | null {
        const cents = Money.fromDecimal({ amount: String(suggestedCoins), currency: COIN }).toCents();
        return this.isPlausible(cents, paidCents) ? cents : null;
    }

    private isPlausible(recommendedCents: number, paidCents: number): boolean {
        const ratio = recommendedCents / paidCents;
        const { MAX_PRICE_RATIO, MIN_PRICE_RATIO } = RecommendedPriceTranslator;
        return ratio <= MAX_PRICE_RATIO && ratio >= MIN_PRICE_RATIO;
    }
}
