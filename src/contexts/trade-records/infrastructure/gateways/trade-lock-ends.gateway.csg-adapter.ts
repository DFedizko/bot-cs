import type { TradeLockEndsGateway } from "../../application/reconcile-trades/trade-lock-ends.gateway";
import type { DatedTradeLock } from "../../application/trade-locks.dao";
import type { CsgTradeHistoryHttp } from "../http/csgoempire/csg-trade-history.http";
import type { Trade } from "../http/csgoempire/get-trade";

export class TradeLockEndsGatewayCsgAdapter implements TradeLockEndsGateway {
    private static readonly MS_PER_SECOND = 1000;

    constructor(private readonly http: CsgTradeHistoryHttp) {}

    async readLockEnds(): Promise<DatedTradeLock[]> {
        const { data } = await this.http.getActiveTrades();
        return data.withdrawals.flatMap((trade) => this.lockOf(trade));
    }

    private lockOf({ id, metadata }: Trade): DatedTradeLock[] {
        const endsAt = metadata.trade_protection_end_at;
        if (endsAt === undefined || endsAt === null) return [];
        return [{ purchaseId: id, endsAt: endsAt * TradeLockEndsGatewayCsgAdapter.MS_PER_SECOND }];
    }
}
