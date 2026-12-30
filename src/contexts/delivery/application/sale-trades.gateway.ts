import type { SaleTradePhase } from "../domain/sale-offer-follow-up/sale-trade-phase";

export type SaleTradeDTO = {
    depositId: number;
    assetId: string;
    marketHashName: string;
    buyerSteamId: string;
    tradeUrl: string;
    listedAt?: number;
    expiresAt?: string;
    phase: SaleTradePhase;
};

export interface SaleTradesGateway {
    findSaleTrade(depositId: number): Promise<SaleTradeDTO | undefined>;
    listSaleTrades(): Promise<SaleTradeDTO[]>;
}
