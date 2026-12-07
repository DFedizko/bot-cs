import type { SaleTradeDTO, SaleTradesGateway } from "../../application/send-sale-offer/sale-trades.gateway";
import type { CsgDeliveryHttp } from "../http/csgoempire/csg-delivery.http";
import type { GetActiveTradesDeposit } from "../http/csgoempire/get-active-trades";
import type { TradeStatus } from "../http/csgoempire/types/trade-status";

const SENDING: TradeStatus = 3;
const MS_IN_SECOND = 1000;
const NO_BUYER = "";
const NO_TRADE_URL = "";

export class SaleTradesGatewayAdapter implements SaleTradesGateway {
    constructor(private readonly http: CsgDeliveryHttp) {}

    async findSaleTrade(depositId: number): Promise<SaleTradeDTO | undefined> {
        const { data } = await this.http.getActiveTrades();
        const deposit = data.deposits.find((active) => active.id === depositId);
        return deposit && this.mapToDto(deposit);
    }

    private mapToDto(deposit: GetActiveTradesDeposit): SaleTradeDTO {
        const { partner, trade_url, expires_at } = deposit.metadata;
        return {
            depositId: deposit.id,
            assetId: String(deposit.item.asset_id),
            buyerSteamId: partner?.steam_id ?? NO_BUYER,
            tradeUrl: trade_url ?? NO_TRADE_URL,
            expiresAt: this.toIsoDate(expires_at),
            awaitsOffer: deposit.status === SENDING && trade_url !== undefined && expires_at !== undefined,
        };
    }

    private toIsoDate(epochSeconds: number | undefined): string | undefined {
        return epochSeconds === undefined ? undefined : new Date(epochSeconds * MS_IN_SECOND).toISOString();
    }
}
