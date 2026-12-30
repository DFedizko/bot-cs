import type {
    SteamLibraryAcceptStatus,
    SteamLibraryError,
    SteamLibraryItem,
    SteamLibraryOffer,
    SteamLibrarySendStatus,
    SteamExchangeCallback,
} from "@/contexts/delivery/external/steam/steam-libraries";
import { STEAM_OFFER_STATE } from "@/contexts/delivery/infrastructure/steam/steam-trade-offer";
import type { NetworkOffer } from "./steam-network.fake";
import type { SteamNetworkLibrariesFake } from "./steam-network-libraries.fake";
import {
    steamNoTradeId,
    steamOfferNotActive,
    steamOfferUnavailable,
    steamStateUnread,
} from "./__mocks__/steam-errors.mock";

const COMPLETE = 3;
const CLOSABLE_STATES: number[] = [STEAM_OFFER_STATE.ACTIVE, STEAM_OFFER_STATE.CREATED_NEEDS_CONFIRMATION];

export class SteamNetworkOfferFake implements SteamLibraryOffer {
    id?: string;
    state: number = STEAM_OFFER_STATE.INVALID;
    readonly message = "";
    itemsToGive: SteamLibraryItem[] = [];
    itemsToReceive: SteamLibraryItem[] = [];
    isOurOffer = true;
    created: Date | null = null;
    updated: Date | null = null;
    escrowEnds: Date | null = null;

    constructor(
        private readonly libraries: SteamNetworkLibrariesFake,
        private readonly partnerSteamId: string,
        private readonly known?: NetworkOffer,
    ) {
        if (known) this.copy(known);
    }

    get partner() {
        return { getSteamID64: () => this.partnerSteamId };
    }

    isGlitched(): boolean {
        return this.itemsToGive.length + this.itemsToReceive.length === 0;
    }

    addMyItem(item: SteamLibraryItem): boolean {
        this.itemsToGive.push(item);
        return true;
    }

    send(callback: (error: SteamLibraryError, status: SteamLibrarySendStatus) => void): void {
        const { network, steamId } = this.libraries;
        const draft = { from: steamId, to: this.partnerSteamId, gives: this.ownedItems() };
        const act = (): SteamLibrarySendStatus => {
            this.copy(network.offer(draft, STEAM_OFFER_STATE.CREATED_NEEDS_CONFIRMATION));
            return "pending";
        };
        this.libraries.answer("send", act, callback);
    }

    accept(_skip: boolean, callback: (error: SteamLibraryError, status: SteamLibraryAcceptStatus) => void): void {
        if (this.state !== STEAM_OFFER_STATE.ACTIVE) return callback(steamOfferNotActive(this.id ?? ""), "accepted");
        const act = (): SteamLibraryAcceptStatus => {
            this.libraries.network.accept(this.known!);
            return "accepted";
        };
        const unread = (reason: Error) => steamStateUnread(reason.message);
        this.libraries.answer("accept", act, callback, unread);
    }

    decline(callback: (error: SteamLibraryError) => void): void {
        if (!this.known || !CLOSABLE_STATES.includes(this.state)) return callback(steamOfferUnavailable(this.id ?? ""));
        const { CANCELED, DECLINED } = STEAM_OFFER_STATE;
        const act = () => this.libraries.network.settle(this.known!, this.isOurOffer ? CANCELED : DECLINED);
        this.libraries.answer("decline", act, callback);
    }

    getExchangeDetails(callback: SteamExchangeCallback): void {
        if (this.state !== STEAM_OFFER_STATE.ACCEPTED) return callback(steamNoTradeId(), 0, new Date(0), [], []);
        const { updatedAt, movedTo } = this.known!;
        const received = movedTo[this.libraries.steamId] ?? [];
        const sent = movedTo[this.partnerSteamId] ?? [];
        this.libraries.answer(
            "getExchangeDetails",
            () => undefined,
            (error) => callback(error, COMPLETE, new Date(updatedAt), received, sent),
        );
    }

    private copy(offer: NetworkOffer): void {
        this.isOurOffer = offer.from === this.libraries.steamId;
        this.id = offer.id;
        this.state = offer.state;
        this.itemsToGive = this.isOurOffer ? offer.gives : offer.asks;
        this.itemsToReceive = this.isOurOffer ? offer.asks : offer.gives;
        this.created = new Date(offer.createdAt);
        this.updated = new Date(offer.updatedAt);
        this.escrowEnds = offer.escrowEndsAt === null ? null : new Date(offer.escrowEndsAt);
    }

    private ownedItems(): SteamLibraryItem[] {
        const owned = this.libraries.network.itemsOf(this.libraries.steamId);
        return this.itemsToGive.map(
            (item) => owned.find(({ assetid }) => String(assetid) === String(item.assetid)) ?? item,
        );
    }
}
