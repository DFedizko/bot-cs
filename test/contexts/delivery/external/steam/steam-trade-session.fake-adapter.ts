// Shapes from steam-tradeoffer-manager 2.13 TradeOffer / CEconItem docs, checked 2026-11-20;
// createOffer, send, getInventoryContents and getOffers(ActiveOnly, historicalCutoff) checked 2026-12-02.
import type { SteamTradeSession } from "@/contexts/delivery/infrastructure/steam/steam-trade-session";
import {
    STEAM_OFFER_STATE,
    type SteamAcceptStatus,
    type SteamEconItem,
    type SteamOfferState,
    type SteamTradeOffer,
} from "@/contexts/delivery/infrastructure/steam/steam-trade-offer";
import type { SteamOfferSent, SteamOfferToSend } from "@/contexts/delivery/infrastructure/steam/steam-offer-sender";
import type { SteamWebAccessToken } from "@/contexts/delivery/infrastructure/steam/steam-access-token-reader";
import { SteamTradeError } from "@/contexts/delivery/infrastructure/steam/errors/steam-trade.error";
import { STEAM_ACCESS_TOKEN, TRACKED_STEAM_ID } from "../http/csgoempire/__mocks__/trade-tracking.mock";

export type SteamFakeScenario = {
    confirmationRequired?: boolean;
    acceptTimesOut?: boolean;
    holdOnAccept?: boolean;
    inventory?: readonly SteamEconItem[];
    sendWithoutConfirmation?: boolean;
    steamId?: string;
    accessTokenUnavailable?: boolean;
};

const NO_HOLD = null;
const NOT_YET_UPDATED = null;
const TIMED_OUT = "ETIMEDOUT";
const FIRST_SENT_OFFER_ID = 8_000_000_001;
const NO_ACCESS_TOKEN = "Steam gave no web access token";
const OPEN_STATES: readonly SteamOfferState[] = [
    STEAM_OFFER_STATE.ACTIVE,
    STEAM_OFFER_STATE.CREATED_NEEDS_CONFIRMATION,
];

export class SteamTradeSessionFakeAdapter implements SteamTradeSession {
    private readonly store: Map<string, SteamTradeOffer>;
    private readonly awaitingConfirmation = new Set<string>();
    private nextOfferId = FIRST_SENT_OFFER_ID;

    constructor(
        offers: readonly SteamTradeOffer[],
        private readonly scenario: SteamFakeScenario = {},
    ) {
        this.store = new Map(offers.map((offer) => [offer.id, structuredClone(offer)]));
    }

    async getReceivedActiveOffers(): Promise<SteamTradeOffer[]> {
        return [...this.store.values()]
            .filter((offer) => this.isReceivedActive(offer))
            .map((offer) => structuredClone(offer));
    }

    async getSentOffersSince(): Promise<SteamTradeOffer[]> {
        return [...this.store.values()].filter((offer) => offer.isOurOffer).map((offer) => structuredClone(offer));
    }

    async getOffer(offerId: string): Promise<SteamTradeOffer> {
        return structuredClone(this.findOffer(offerId));
    }

    async getOfferState(offerId: string): Promise<SteamOfferState> {
        return this.findOffer(offerId).state;
    }

    async getTradableItems(appId: number, contextId: string): Promise<SteamEconItem[]> {
        return (this.scenario.inventory ?? [])
            .filter((item) => item.appid === appId && item.contextid === contextId)
            .map((item) => structuredClone(item));
    }

    async sendOffer(offer: SteamOfferToSend): Promise<SteamOfferSent> {
        const item = this.findInInventory(offer);
        const id = String(this.nextOfferId++);
        const needsConfirmation = !this.scenario.sendWithoutConfirmation;
        this.store.set(id, this.createSentOffer(id, offer.partnerSteamId, item, needsConfirmation));
        return { id, status: needsConfirmation ? "pending" : "sent" };
    }

    async acceptOffer(offerId: string): Promise<SteamAcceptStatus> {
        const offer = this.findActive(offerId);
        if (this.scenario.acceptTimesOut) return this.acceptThenTimeOut(offer);
        if (this.scenario.holdOnAccept) return this.moveTo(offer, STEAM_OFFER_STATE.IN_ESCROW, "escrow");
        if (!this.scenario.confirmationRequired) return this.moveTo(offer, STEAM_OFFER_STATE.ACCEPTED, "accepted");
        this.awaitingConfirmation.add(offerId);
        return "pending";
    }

    async cancelOffer(offerId: string): Promise<void> {
        const offer = this.findOffer(offerId);
        if (!offer.isOurOffer)
            return void this.moveTo(this.findActive(offerId), STEAM_OFFER_STATE.DECLINED, "accepted");
        if (!OPEN_STATES.includes(offer.state)) throw new SteamTradeError(`Offer #${offerId} is not open`);
        this.moveTo(offer, STEAM_OFFER_STATE.CANCELED, "accepted");
    }

    settle(offerId: string, state: SteamOfferState): void {
        this.moveTo(this.findOffer(offerId), state, "accepted");
    }

    async getWebAccessToken(): Promise<SteamWebAccessToken> {
        if (this.scenario.accessTokenUnavailable) throw new SteamTradeError(NO_ACCESS_TOKEN);
        return { steamId: this.scenario.steamId ?? TRACKED_STEAM_ID, accessToken: STEAM_ACCESS_TOKEN };
    }

    async confirmOffer(offerId: string): Promise<void> {
        const offer = this.store.get(offerId);
        if (offer?.state === STEAM_OFFER_STATE.CREATED_NEEDS_CONFIRMATION) {
            this.store.set(offerId, { ...offer, state: STEAM_OFFER_STATE.ACTIVE });
            return;
        }
        if (!this.awaitingConfirmation.delete(offerId))
            throw new SteamTradeError(`Could not act on confirmation for offer ${offerId}`);
        this.moveTo(this.findActive(offerId), STEAM_OFFER_STATE.ACCEPTED, "accepted");
    }

    private findOffer(offerId: string): SteamTradeOffer {
        const offer = this.store.get(offerId);
        if (!offer) throw new SteamTradeError(`No offer #${offerId}`);
        return offer;
    }

    private findInInventory(offer: SteamOfferToSend): SteamEconItem {
        const item = (this.scenario.inventory ?? []).find((owned) => this.isSameItem(owned, offer));
        if (!item) throw new SteamTradeError(`Item ${offer.item.assetid} is not in the inventory`);
        return item;
    }

    private isSameItem(owned: SteamEconItem, offer: SteamOfferToSend): boolean {
        const { assetid, appid, contextid } = offer.item;
        return owned.assetid === assetid && owned.appid === appid && owned.contextid === contextid;
    }

    private createSentOffer(
        id: string,
        partner: string,
        item: SteamEconItem,
        needsConfirmation: boolean,
    ): SteamTradeOffer {
        return {
            id,
            partner,
            state: needsConfirmation ? STEAM_OFFER_STATE.CREATED_NEEDS_CONFIRMATION : STEAM_OFFER_STATE.ACTIVE,
            message: "",
            itemsToGive: [structuredClone(item)],
            itemsToReceive: [],
            isOurOffer: true,
            isGlitched: false,
            escrowEndsAt: NO_HOLD,
            updatedAt: NOT_YET_UPDATED,
        };
    }

    private acceptThenTimeOut(offer: SteamTradeOffer): never {
        this.moveTo(offer, STEAM_OFFER_STATE.ACCEPTED, "accepted");
        throw new SteamTradeError(TIMED_OUT);
    }

    private findActive(offerId: string): SteamTradeOffer {
        const offer = this.store.get(offerId);
        if (!offer || offer.state !== STEAM_OFFER_STATE.ACTIVE)
            throw new SteamTradeError(`Offer #${offerId} is not active, so it may not be accepted`);
        return offer;
    }

    private isReceivedActive(offer: SteamTradeOffer): boolean {
        return offer.state === STEAM_OFFER_STATE.ACTIVE && !offer.isOurOffer;
    }

    private moveTo(offer: SteamTradeOffer, state: SteamOfferState, status: SteamAcceptStatus): SteamAcceptStatus {
        this.store.set(offer.id, { ...offer, state });
        return status;
    }
}
