import type { SteamAccessTokenReader } from "./steam-access-token-reader";
import type { SteamInventory } from "./steam-inventory";
import type { SteamOfferAcceptor } from "./steam-offer-acceptor";
import type { SteamOfferCanceller } from "./steam-offer-canceller";
import type { SteamOfferConfirmer } from "./steam-offer-confirmer";
import type { SteamOfferSender } from "./steam-offer-sender";
import type { SteamOfferStateReader } from "./steam-offer-state-reader";
import type { SteamReceivedOffers } from "./steam-received-offers";
import type { SteamReceivedProperties } from "./steam-received-properties";
import type { SteamSentOffers } from "./steam-sent-offers";

export interface SteamTradeSession
    extends
        SteamReceivedOffers,
        SteamOfferStateReader,
        SteamOfferAcceptor,
        SteamOfferCanceller,
        SteamOfferConfirmer,
        SteamSentOffers,
        SteamOfferSender,
        SteamInventory,
        SteamReceivedProperties,
        SteamAccessTokenReader {}
