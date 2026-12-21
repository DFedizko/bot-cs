import type { SteamCallContext } from "./steam-call-context";
import type { SteamAcceptStatus } from "./steam-trade-offer";

export interface SteamOfferAcceptor {
    acceptOffer(offerId: string, context?: SteamCallContext): Promise<SteamAcceptStatus>;
}
