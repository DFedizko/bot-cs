export type ActiveDepositDTO = {
    depositId: number;
    itemId: number;
    assetId: string;
    appId: number;
    marketHashName: string;
    coinValue: number;
    status: number;
    statusMessage?: string;
    tradeOfferId?: number;
    deadline?: number;
    tradeUrl?: string;
    buyerSteamId?: string;
    reportedAt?: number;
};

export interface ActiveDepositsGateway {
    listActive(): Promise<ActiveDepositDTO[]>;
}
