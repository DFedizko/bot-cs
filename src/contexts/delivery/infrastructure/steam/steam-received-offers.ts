import type { SteamCallContext } from "./steam-call-context";
import type { SteamTradeOffer } from "./steam-trade-offer";

export interface SteamReceivedOffers {
    getReceivedActiveOffers(context?: SteamCallContext): Promise<SteamTradeOffer[]>;
    getReceivedOffersSince(since: Date): Promise<SteamTradeOffer[]>;
}
