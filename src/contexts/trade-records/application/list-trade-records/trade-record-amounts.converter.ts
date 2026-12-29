import type { UserCurrency } from "@/contexts/shared-kernel/domain/user-currency";
import type { CoinCentsConverter } from "../coin-cents.converter";
import type { TradeRecordListItemDto } from "./list-trade-records.response";

export class TradeRecordAmountsConverter {
    constructor(private readonly coinCents: CoinCentsConverter) {}

    showIn(item: TradeRecordListItemDto, currency: UserCurrency): TradeRecordListItemDto {
        const convert = (coinCents: number | null) => this.convert(coinCents, currency);
        return {
            ...item,
            purchaseCents: convert(item.purchaseCents),
            purchaseReferenceCents: convert(item.purchaseReferenceCents),
            listedCents: convert(item.listedCents),
            listedReferenceCents: convert(item.listedReferenceCents),
            saleCents: convert(item.saleCents),
            saleReferenceCents: convert(item.saleReferenceCents),
            creditedCents: convert(item.creditedCents),
            profitCents: convert(item.profitCents),
        };
    }

    private convert(coinCents: number | null, currency: UserCurrency): number | null {
        if (coinCents === null) return null;
        return this.coinCents.showIn(coinCents, currency);
    }
}
