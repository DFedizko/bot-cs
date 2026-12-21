import type { SteamCallContext } from "./steam-call-context";
import type { SteamOfferState } from "./steam-trade-offer";

export interface SteamOfferStateReader {
    getOfferState(offerId: string, context?: SteamCallContext): Promise<SteamOfferState>;
}
