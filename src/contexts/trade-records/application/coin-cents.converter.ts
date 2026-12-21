import { COIN } from "@/contexts/shared-kernel/domain/currencies";
import type { CurrencyConverter } from "@/contexts/shared-kernel/domain/currency-converter";
import { Money } from "@/packages/domain-primitives/money";
import { UserCurrency } from "@/contexts/shared-kernel/domain/user-currency";

type Conversion = (coins: Money) => Money;

export class CoinCentsConverter {
    private readonly conversions: Record<UserCurrency, Conversion>;

    constructor(converter: CurrencyConverter) {
        this.conversions = {
            [UserCurrency.COIN]: (coins) => coins,
            [UserCurrency.USD]: (coins) => converter.fromCoinToUsd(coins),
            [UserCurrency.EUR]: (coins) => converter.fromCoinToEur(coins),
            [UserCurrency.GBP]: (coins) => converter.fromCoinToGbp(coins),
        };
    }

    showIn(coinCents: number, currency: UserCurrency): number {
        return this.conversions[currency](Money.fromCents({ amount: coinCents, currency: COIN })).toCents();
    }
}
