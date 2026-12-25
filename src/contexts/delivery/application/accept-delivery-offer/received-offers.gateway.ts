export type OfferItemDTO = { assetId: string; appId: number; marketHashName: string; isCommodity: boolean };

export type TradeOfferDTO = {
    id: string;
    partnerSteamId: string;
    isActive: boolean;
    isGlitched: boolean;
    isOnHold: boolean;
    itemsToGive: OfferItemDTO[];
    itemsToReceive: OfferItemDTO[];
};

export interface ReceivedOffersGateway {
    listReceivedActive(accountId: number, tradeId: number): Promise<TradeOfferDTO[]>;
    listAcceptedSince(accountId: number, sinceMs: number): Promise<TradeOfferDTO[]>;
}
