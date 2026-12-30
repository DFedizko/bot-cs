import type { SaleItem } from "../domain/sale-offer/sale-item";
import type { SentOfferStatus } from "../domain/sale-offer-verification/sent-offer-status";

export type SentOfferDTO = {
    id: string;
    partnerSteamId: string;
    status: SentOfferStatus;
    itemsToGive: SaleItem[];
    itemsToReceive: SaleItem[];
    createdAt: number | null;
    updatedAt: number | null;
};

export const SENT_OFFERS_LOOKBACK_MS = 24 * 60 * 60 * 1000;

export type OfferToSendDTO = { tradeUrl: string; partnerSteamId: string; item: SaleItem };

export interface SaleOffersGateway {
    listSentSince(accountId: number, sinceMs: number): Promise<SentOfferDTO[]>;
    getSent(accountId: number, offerId: string): Promise<SentOfferDTO>;
    send(accountId: number, offer: OfferToSendDTO): Promise<string>;
    confirm(accountId: number, offerId: string): Promise<void>;
    cancel(accountId: number, offerId: string): Promise<void>;
}
