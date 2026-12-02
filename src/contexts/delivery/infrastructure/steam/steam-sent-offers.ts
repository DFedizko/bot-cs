import type { SteamTradeOffer } from "./steam-trade-offer";

export interface SteamSentOffers {
    getSentOffersSince(since: Date): Promise<SteamTradeOffer[]>;
    getOffer(offerId: string): Promise<SteamTradeOffer>;
}
