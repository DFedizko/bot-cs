import type { SaleTradePhase } from "./sale-trade-phase";

export type SaleTradeDTO = {
    depositId: number;
    assetId: string;
    marketHashName: string;
    buyerSteamId: string;
    tradeUrl: string;
    expiresAt?: string;
    phase: SaleTradePhase;
};

export interface SaleTradesGateway {
    findSaleTrade(depositId: number): Promise<SaleTradeDTO | undefined>;
}
