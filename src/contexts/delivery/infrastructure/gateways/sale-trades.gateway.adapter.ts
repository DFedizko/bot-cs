import type { SaleTradeDTO, SaleTradesGateway } from "../../application/sale-trades.gateway";
import { SaleTradePhase } from "../../domain/sale-offer-follow-up/sale-trade-phase";
import type { CsgDeliveryHttp } from "../http/csgoempire/csg-delivery.http";
import type { GetActiveTradesDeposit } from "../http/csgoempire/get-active-trades";
import type { TradeStatus } from "../http/csgoempire/types/trade-status";

const SENDING: TradeStatus = 3;
const COMPLETED: TradeStatus = 6;
const CANCELED: TradeStatus = 8;
const TIMED_OUT: TradeStatus = 9;
const CREDITED: TradeStatus = 10;
const COMPLETED_BUT_REVERSIBLE: TradeStatus = 13;
const TIMED_OUT_BUT_REVERSIBLE: TradeStatus = 15;
const ENDED_PHASES: ReadonlyMap<TradeStatus, SaleTradePhase> = new Map([
    [COMPLETED, SaleTradePhase.COMPLETED],
    [CREDITED, SaleTradePhase.COMPLETED],
    [COMPLETED_BUT_REVERSIBLE, SaleTradePhase.COMPLETED],
    [CANCELED, SaleTradePhase.CANCELLED],
    [TIMED_OUT, SaleTradePhase.TIMED_OUT],
    [TIMED_OUT_BUT_REVERSIBLE, SaleTradePhase.TIMED_OUT],
]);
const MS_IN_SECOND = 1000;
const NO_BUYER = "";
const NO_TRADE_URL = "";

export class SaleTradesGatewayAdapter implements SaleTradesGateway {
    constructor(private readonly http: CsgDeliveryHttp) {}

    async findSaleTrade(depositId: number): Promise<SaleTradeDTO | undefined> {
        const trades = await this.listSaleTrades();
        return trades.find((trade) => trade.depositId === depositId);
    }

    async listSaleTrades(): Promise<SaleTradeDTO[]> {
        const { data } = await this.http.getActiveTrades();
        return data.deposits.map((deposit) => this.mapToDto(deposit));
    }

    private mapToDto(deposit: GetActiveTradesDeposit): SaleTradeDTO {
        const { partner, trade_url, expires_at } = deposit.metadata;
        return {
            depositId: deposit.id,
            assetId: String(deposit.item.asset_id),
            marketHashName: deposit.item.market_name,
            buyerSteamId: partner?.steam_id ?? NO_BUYER,
            tradeUrl: trade_url ?? NO_TRADE_URL,
            expiresAt: this.toIsoDate(expires_at),
            phase: this.phaseOf(deposit),
        };
    }

    private toIsoDate(epochSeconds: number | undefined): string | undefined {
        return epochSeconds === undefined ? undefined : new Date(epochSeconds * MS_IN_SECOND).toISOString();
    }

    private phaseOf({ status, metadata }: GetActiveTradesDeposit): SaleTradePhase {
        const ended = status === undefined ? undefined : ENDED_PHASES.get(status);
        if (ended) return ended;
        const awaitsOffer = status === SENDING && metadata.trade_url !== undefined && metadata.expires_at !== undefined;
        return awaitsOffer ? SaleTradePhase.AWAITING_OFFER : SaleTradePhase.IN_PROGRESS;
    }
}
