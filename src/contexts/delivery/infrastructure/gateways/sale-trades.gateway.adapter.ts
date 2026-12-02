import type { SaleTradeDTO, SaleTradesGateway } from "../../application/send-sale-offer/sale-trades.gateway";
import type { CsgDeliveryHttp } from "../http/csgoempire/csg-delivery.http";
import type { GetActiveTradesDeposit } from "../http/csgoempire/get-active-trades";
import type { TradeStatus } from "../http/csgoempire/types/trade-status";

const PROCESSING: TradeStatus = 2;
const SENDING: TradeStatus = 3;
const CONFIRMING: TradeStatus = 4;
const AWAITING_OUR_OFFER: readonly TradeStatus[] = [PROCESSING, SENDING, CONFIRMING];
const MS_IN_SECOND = 1000;
const NO_BUYER = "";

export class SaleTradesGatewayAdapter implements SaleTradesGateway {
    constructor(private readonly http: CsgDeliveryHttp) {}

    async findSaleTrade(depositId: number): Promise<SaleTradeDTO | undefined> {
        const { data } = await this.http.getActiveTrades();
        const deposit = data.deposits.find((active) => active.id === depositId);
        return deposit && this.mapToDto(deposit);
    }

    private mapToDto(deposit: GetActiveTradesDeposit): SaleTradeDTO {
        return {
            depositId: deposit.id,
            assetId: String(deposit.item.asset_id),
            buyerSteamId: deposit.metadata.partner?.steam_id ?? NO_BUYER,
            tradeUrl: deposit.metadata.trade_url,
            expiresAt: new Date(deposit.metadata.expires_at * MS_IN_SECOND).toISOString(),
            awaitsOffer: AWAITING_OUR_OFFER.includes(deposit.status),
        };
    }
}
