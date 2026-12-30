import TradeOfferManager from "steam-tradeoffer-manager";
import type { SteamCall } from "./steam-call";
import type { SteamLibraryManager, SteamLibraryOffer } from "./steam-libraries";

export type SteamOffersPicker = (sent: SteamLibraryOffer[], received: SteamLibraryOffer[]) => SteamLibraryOffer[];

export class SteamOffersReader {
    constructor(
        private readonly manager: SteamLibraryManager,
        private readonly call: SteamCall,
    ) {}

    list(since: Date | null, pick: SteamOffersPicker): Promise<SteamLibraryOffer[]> {
        return this.call.run<SteamLibraryOffer[]>("getOffers", (resolve, reject) =>
            this.manager.getOffers(TradeOfferManager.EOfferFilter.ActiveOnly, since, (error, sent, received) =>
                error ? reject(error) : resolve(pick(sent, received)),
            ),
        );
    }

    read(offerId: string): Promise<SteamLibraryOffer> {
        return this.call.run<SteamLibraryOffer>("getOffer", (resolve, reject) =>
            this.manager.getOffer(offerId, (error, offer) => (error ? reject(error) : resolve(offer))),
        );
    }
}
