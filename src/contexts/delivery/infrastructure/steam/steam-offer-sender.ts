export type SteamItemToGive = { assetid: string; appid: number; contextid: string };

export type SteamOfferToSend = { tradeUrl: string; partnerSteamId: string; item: SteamItemToGive };

export type SteamSendStatus = "pending" | "sent";

export type SteamOfferSent = { id: string; status: SteamSendStatus };

export interface SteamOfferSender {
    sendOffer(offer: SteamOfferToSend): Promise<SteamOfferSent>;
}
