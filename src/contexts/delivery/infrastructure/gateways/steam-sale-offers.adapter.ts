import type { OfferToSendDTO, SaleOffersGateway, SentOfferDTO } from "../../application/sale-offers.gateway";
import type { SaleInventoryGateway } from "../../application/send-sale-offer/sale-inventory.gateway";
import type { SteamCredentials } from "../../application/steam-credentials";
import type { SaleItem } from "../../domain/sale-offer/sale-item";
import { SentOfferStatus } from "../../domain/sale-offer-verification/sent-offer-status";
import type { SteamSessions } from "../steam/steam-sessions";
import type { SteamTradeSession } from "../steam/steam-trade-session";
import {
    STEAM_OFFER_STATE,
    type SteamEconItem,
    type SteamOfferState,
    type SteamTradeOffer,
} from "../steam/steam-trade-offer";

const STATUSES_BY_STATE: Partial<Record<SteamOfferState, SentOfferStatus>> = {
    [STEAM_OFFER_STATE.ACTIVE]: SentOfferStatus.ACTIVE,
    [STEAM_OFFER_STATE.CREATED_NEEDS_CONFIRMATION]: SentOfferStatus.NEEDS_CONFIRMATION,
    [STEAM_OFFER_STATE.ACCEPTED]: SentOfferStatus.ACCEPTED,
    [STEAM_OFFER_STATE.IN_ESCROW]: SentOfferStatus.ACCEPTED,
    [STEAM_OFFER_STATE.DECLINED]: SentOfferStatus.DECLINED,
    [STEAM_OFFER_STATE.EXPIRED]: SentOfferStatus.DECLINED,
    [STEAM_OFFER_STATE.CANCELED]: SentOfferStatus.CANCELLED,
    [STEAM_OFFER_STATE.CANCELED_BY_SECOND_FACTOR]: SentOfferStatus.CANCELLED,
};

export class SteamSaleOffersAdapter implements SaleOffersGateway, SaleInventoryGateway {
    constructor(
        private readonly sessions: SteamSessions,
        private readonly credentials: SteamCredentials,
    ) {}

    async listSentSince(accountId: number, sinceMs: number): Promise<SentOfferDTO[]> {
        const session = await this.sessionOf(accountId);
        const offers = await session.getSentOffersSince(new Date(sinceMs));
        return offers.filter((offer) => offer.isOurOffer).map((offer) => this.mapToDto(offer));
    }

    async getSent(accountId: number, offerId: string): Promise<SentOfferDTO> {
        const session = await this.sessionOf(accountId);
        return this.mapToDto(await session.getOffer(offerId));
    }

    async send(accountId: number, offer: OfferToSendDTO): Promise<string> {
        const session = await this.sessionOf(accountId);
        const { assetId, appId, contextId } = offer.item;
        const sent = await session.sendOffer({
            tradeUrl: offer.tradeUrl,
            partnerSteamId: offer.partnerSteamId,
            item: { assetid: assetId, appid: appId, contextid: contextId },
        });
        return sent.id;
    }

    async confirm(accountId: number, offerId: string): Promise<void> {
        const session = await this.sessionOf(accountId);
        await session.confirmOffer(offerId);
    }

    async cancel(accountId: number, offerId: string): Promise<void> {
        const session = await this.sessionOf(accountId);
        await session.cancelOffer(offerId);
    }

    async holdsTradable(accountId: number, item: SaleItem): Promise<boolean> {
        const session = await this.sessionOf(accountId);
        const items = await session.getTradableItems(item.appId, item.contextId);
        return items.some((owned) => owned.assetid === item.assetId);
    }

    private async sessionOf(accountId: number): Promise<SteamTradeSession> {
        const { username, password, sharedSecret, identitySecret } = await this.credentials.forAccount(accountId);
        return this.sessions.sessionFor({ accountName: username, password, sharedSecret, identitySecret });
    }

    private mapToDto(offer: SteamTradeOffer): SentOfferDTO {
        return {
            id: offer.id,
            partnerSteamId: offer.partner,
            status: STATUSES_BY_STATE[offer.state] ?? SentOfferStatus.CLOSED,
            itemsToGive: offer.itemsToGive.map((item) => this.mapItem(item)),
            itemsToReceive: offer.itemsToReceive.map((item) => this.mapItem(item)),
            createdAt: offer.createdAt,
            updatedAt: offer.updatedAt,
        };
    }

    private mapItem(item: SteamEconItem): SaleItem {
        return { assetId: item.assetid, appId: item.appid, contextId: item.contextid };
    }
}
