import { RecommendedPrice } from "@/contexts/shared-kernel/domain/recommended-price";
import type {
    ActiveSale,
    ActiveTrades,
    ActiveTradesGateway,
} from "../../application/reconcile-trades/active-trades.gateway";
import type { DatedTradeLock } from "../../application/trade-locks.dao";
import { TradeRecordStatus } from "../../domain/trade-record/trade-record-status";
import type { CsgTradeHistoryHttp } from "../http/csgoempire/csg-trade-history.http";
import type { Trade } from "../http/csgoempire/get-trade";
import { CsgTradeTime } from "./csg-trade-time";

export class ActiveTradesGatewayCsgAdapter implements ActiveTradesGateway {
    private static readonly PROCESSING = 2;
    private static readonly SENDING = 3;
    private static readonly CONFIRMING = 4;
    private static readonly SENT = 5;
    private static readonly COMPLETED_BUT_REVERSIBLE = 13;
    private static readonly SALE_STATUSES = new Map<number, TradeRecordStatus>([
        [ActiveTradesGatewayCsgAdapter.PROCESSING, TradeRecordStatus.LISTED],
        [ActiveTradesGatewayCsgAdapter.CONFIRMING, TradeRecordStatus.SOLD],
        [ActiveTradesGatewayCsgAdapter.SENDING, TradeRecordStatus.SOLD],
        [ActiveTradesGatewayCsgAdapter.SENT, TradeRecordStatus.SOLD],
        [ActiveTradesGatewayCsgAdapter.COMPLETED_BUT_REVERSIBLE, TradeRecordStatus.REVERSIBLE],
    ]);

    constructor(private readonly http: CsgTradeHistoryHttp) {}

    async read(): Promise<ActiveTrades> {
        const { data } = await this.http.getActiveTrades();
        return {
            lockEnds: data.withdrawals.flatMap((trade) => this.lockOf(trade)),
            sales: data.deposits.flatMap((trade) => this.saleOf(trade)),
        };
    }

    private lockOf({ id, metadata }: Trade): DatedTradeLock[] {
        const endsAt = CsgTradeTime.ofSeconds(metadata.trade_protection_end_at);
        return endsAt === null ? [] : [{ purchaseId: id, endsAt }];
    }

    private saleOf({ id, status: reported, item, total_value: priceCents, created_at }: Trade): ActiveSale[] {
        const status = ActiveTradesGatewayCsgAdapter.SALE_STATUSES.get(reported);
        if (status === undefined) return [];
        return [
            {
                depositId: id,
                status,
                assetId: String(item.asset_id),
                marketHashName: item.market_name,
                priceCents,
                listedReferenceCents: RecommendedPrice.centsFromCoins(item.suggested_price, priceCents),
                listedAt: CsgTradeTime.ofDate(created_at),
            },
        ];
    }
}
