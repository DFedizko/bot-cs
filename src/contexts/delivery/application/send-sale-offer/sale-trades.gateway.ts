export type SaleTradeDTO = {
    depositId: number;
    assetId: string;
    buyerSteamId: string;
    tradeUrl: string;
    expiresAt?: string;
    awaitsOffer: boolean;
};

export interface SaleTradesGateway {
    findSaleTrade(depositId: number): Promise<SaleTradeDTO | undefined>;
}
