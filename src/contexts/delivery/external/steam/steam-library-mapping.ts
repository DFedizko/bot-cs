import type { SteamEconItem, SteamOfferState, SteamTradeOffer } from "../../infrastructure/steam/steam-trade-offer";
import type { SteamLibraryItem, SteamLibraryOffer } from "./steam-libraries";

export const mapLibraryItem = (item: SteamLibraryItem): SteamEconItem => ({
    assetid: String(item.assetid),
    appid: Number(item.appid),
    contextid: String(item.contextid),
    classid: String(item.classid),
    instanceid: String(item.instanceid),
    amount: item.amount,
    name: item.name,
    market_hash_name: item.market_hash_name,
    commodity: item.commodity === true,
});

export const mapLibraryOffer = (offer: SteamLibraryOffer): SteamTradeOffer => ({
    id: offer.id ?? "",
    partner: offer.partner.getSteamID64(),
    state: offer.state as SteamOfferState,
    message: offer.message,
    itemsToGive: offer.itemsToGive.map(mapLibraryItem),
    itemsToReceive: offer.itemsToReceive.map(mapLibraryItem),
    isOurOffer: offer.isOurOffer,
    isGlitched: offer.isGlitched(),
    escrowEndsAt: offer.escrowEnds ? offer.escrowEnds.getTime() : null,
    createdAt: offer.created ? offer.created.getTime() : null,
    updatedAt: offer.updated ? offer.updated.getTime() : null,
});
