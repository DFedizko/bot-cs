import { Money } from "@/packages/domain-primitives/money";
import { COIN } from "./currencies";

export class RecommendedPrice {
    static readonly MAX_PRICE_RATIO = 10;
    static readonly MIN_PRICE_RATIO = 1 / RecommendedPrice.MAX_PRICE_RATIO;
    private static readonly DECIMAL_BASE = 10;
    private static readonly MAX_COINS = Number.MAX_SAFE_INTEGER / RecommendedPrice.DECIMAL_BASE ** COIN.getDecimals();

    static centsFromCoins(coins: number | null, paidCents: number): number | null {
        if (!RecommendedPrice.isAmount(coins)) return null;
        const cents = Money.fromDecimal({ amount: coins.toFixed(COIN.getDecimals()), currency: COIN }).toCents();
        return RecommendedPrice.isPlausible(cents, paidCents) ? cents : null;
    }

    private static isAmount(coins: number | null): coins is number {
        return typeof coins === "number" && Number.isFinite(coins) && coins >= 0 && coins <= RecommendedPrice.MAX_COINS;
    }

    private static isPlausible(recommendedCents: number, paidCents: number): boolean {
        const ratio = recommendedCents / paidCents;
        return ratio <= RecommendedPrice.MAX_PRICE_RATIO && ratio >= RecommendedPrice.MIN_PRICE_RATIO;
    }
}
