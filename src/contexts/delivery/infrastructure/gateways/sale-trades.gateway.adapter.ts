import type { SaleTradeDTO, SaleTradesGateway } from "../../application/sale-trades.gateway";
import { SaleTradePhase } from "../../domain/sale-offer-follow-up/sale-trade-phase";
import type { CsgDeliveryHttp } from "../http/csgoempire/csg-delivery.http";
import type { GetActiveTradesDeposit } from "../http/csgoempire/get-active-trades";
import type { TradeStatus } from "../http/csgoempire/types/trade-status";
import { CSG_ENDED_PHASES } from "./csg-ended-phases";

const SENDING: TradeStatus = 3;
const MS_IN_SECOND = 1000;
const UTC_SUFFIX = "Z";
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
            listedAt: this.timeOf(deposit.created_at),
            expiresAt: this.toIsoDate(expires_at),
            phase: this.phaseOf(deposit),
        };
    }

    private timeOf(reported: string): number | undefined {
        return Date.parse(`${reported}${UTC_SUFFIX}`) || undefined;
    }

    private toIsoDate(epochSeconds: number | undefined): string | undefined {
        return epochSeconds ? new Date(epochSeconds * MS_IN_SECOND).toISOString() : undefined;
    }

    private phaseOf({ status, metadata }: GetActiveTradesDeposit): SaleTradePhase {
        const ended = status === undefined ? undefined : CSG_ENDED_PHASES.get(status);
        if (ended) return ended;
        const awaitsOffer = status === SENDING && metadata.trade_url !== undefined && metadata.expires_at !== undefined;
        return awaitsOffer ? SaleTradePhase.AWAITING_OFFER : SaleTradePhase.IN_PROGRESS;
    }
}
