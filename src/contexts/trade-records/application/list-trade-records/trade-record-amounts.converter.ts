import { COIN } from "@/contexts/shared-kernel/domain/currencies";
import type { CurrencyConverter } from "@/contexts/shared-kernel/domain/currency-converter";
import { Money } from "@/packages/domain-primitives/money";
import { UserCurrency } from "@/contexts/shared-kernel/domain/user-currency";
import type { TradeRecordListItemDto } from "./list-trade-records.response";

type Conversion = (coins: Money) => Money;

export class TradeRecordAmountsConverter {
    private readonly conversions: Record<UserCurrency, Conversion>;

    constructor(converter: CurrencyConverter) {
        this.conversions = {
            [UserCurrency.COIN]: (coins) => coins,
            [UserCurrency.USD]: (coins) => converter.fromCoinToUsd(coins),
            [UserCurrency.EUR]: (coins) => converter.fromCoinToEur(coins),
            [UserCurrency.GBP]: (coins) => converter.fromCoinToGbp(coins),
        };
    }

    showIn(item: TradeRecordListItemDto, currency: UserCurrency): TradeRecordListItemDto {
        const convert = (coinCents: number | null) => this.convert(coinCents, currency);
        return {
            ...item,
            purchaseCents: convert(item.purchaseCents),
            recommendedCents: convert(item.recommendedCents),
            listedCents: convert(item.listedCents),
            saleCents: convert(item.saleCents),
            creditedCents: convert(item.creditedCents),
            profitCents: convert(item.profitCents),
        };
    }

    private convert(coinCents: number | null, currency: UserCurrency): number | null {
        if (coinCents === null) return null;
        return this.conversions[currency](Money.fromCents({ amount: coinCents, currency: COIN })).toCents();
    }
}
