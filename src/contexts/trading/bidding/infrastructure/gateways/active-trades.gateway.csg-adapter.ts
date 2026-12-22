import type { TradeStatus } from "@/contexts/trading/shared/infrastructure/csgoempire/types/trade-status";
import type { ActiveTradesDTO, ActiveTradesGateway } from "../../application/synchronize-account/active-trades.gateway";
import type { CsgoempireTradeHttp } from "../http/csgoempire/csgoempire-trade.http";

const ERROR: TradeStatus = -1;
const COMPLETED: TradeStatus = 6;
const DECLINED: TradeStatus = 7;
const CANCELED: TradeStatus = 8;
const TIMED_OUT: TradeStatus = 9;
const COMPLETED_BUT_REVERSIBLE: TradeStatus = 13;
const TRADE_REVERSED: TradeStatus = 14;
const TIMED_OUT_BUT_REVERSIBLE: TradeStatus = 15;

const SETTLED_STATUSES: readonly TradeStatus[] = [
    ERROR,
    COMPLETED,
    DECLINED,
    CANCELED,
    TIMED_OUT,
    COMPLETED_BUT_REVERSIBLE,
    TRADE_REVERSED,
    TIMED_OUT_BUT_REVERSIBLE,
];

export class ActiveTradesGatewayCsgAdapter implements ActiveTradesGateway {
    constructor(private readonly csgoempireTradeHttp: CsgoempireTradeHttp) {}

    async getActiveTrades(): Promise<ActiveTradesDTO[]> {
        const response = await this.csgoempireTradeHttp.getActiveTrades();
        return response.data.withdrawals
            .filter((withdraw) => !SETTLED_STATUSES.includes(withdraw.status))
            .map((withdraw) => ({ itemId: withdraw.item_id, value: withdraw.total_value }));
    }
}
