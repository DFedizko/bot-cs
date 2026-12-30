// Behaviour: the libraries' own code in node_modules (steam-tradeoffer-manager, steamcommunity, steam-user), read
// 2026-12-25. A lost connection (NoConnection, 3): production.
// An accepted item gets a new asset id, as in Steam's trade history (GetTradeStatus' new_assetid).
// Nobody saw whether our own session is shown an item still protected after a trade: hidesArrivals covers both.
import SteamID from "steamid";
import { FailurePlanFake } from "@/__builders__/failure-plan.fake";
import { STEAM_OFFER_STATE, type SteamOfferState } from "@/contexts/delivery/infrastructure/steam/steam-trade-offer";
import type { SteamLibraryItem, SteamLibraryTradedItem } from "@/contexts/delivery/external/steam/steam-libraries";
import { SteamNetworkLibrariesFake } from "./steam-network-libraries.fake";
import { steamConfirmationRefused, steamNoConfirmation, steamNoConnection } from "./__mocks__/steam-errors.mock";

export type SteamAccountFake = { steamId: string; items: SteamLibraryItem[] };
export type NetworkOffer = {
    id: string;
    from: string;
    to: string;
    gives: SteamLibraryItem[];
    asks: SteamLibraryItem[];
    state: SteamOfferState;
    createdAt: number;
    updatedAt: number;
    escrowEndsAt: number | null;
    movedTo: Record<string, SteamLibraryTradedItem[]>;
};
export type OfferDraft = Pick<NetworkOffer, "from" | "to"> &
    Partial<Pick<NetworkOffer, "gives" | "asks" | "escrowEndsAt">>;

const LOGIN = /^login$/;
const FIRST_OFFER_ID = 6_900_000_001;
const FIRST_NEW_ASSET_ID = 47_000_000_001;

export class SteamNetworkFake {
    readonly failures = new FailurePlanFake();
    readonly calls: string[] = [];
    hidesArrivals = false;
    private readonly accounts = new Map<string, SteamAccountFake>();
    private readonly libraries = new Map<string, SteamNetworkLibrariesFake>();
    private readonly offers: NetworkOffer[] = [];
    private readonly arrivals = new Set<string>();
    private nextAssetId = FIRST_NEW_ASSET_ID;

    join(steamId: string, items: SteamLibraryItem[] = []): SteamAccountFake {
        const account = { steamId, items: [...items] };
        this.accounts.set(steamId, account);
        return account;
    }

    librariesFor(steamId: string): SteamNetworkLibrariesFake {
        const libraries = new SteamNetworkLibrariesFake(this, steamId);
        this.libraries.set(steamId, libraries);
        return libraries;
    }

    dropConnectionOf(steamId: string, error: Error): void {
        const client = this.libraries.get(steamId)?.client;
        client?.emit("error", error);
        client?.logOff();
    }

    loseConnectionOf(steamId: string, durationMs: number): void {
        this.failures.failFor(durationMs, LOGIN, steamNoConnection());
        this.dropConnectionOf(steamId, steamNoConnection());
    }

    offer(draft: OfferDraft, state: SteamOfferState = STEAM_OFFER_STATE.ACTIVE): NetworkOffer {
        const id = String(FIRST_OFFER_ID + this.offers.length);
        const dates = { createdAt: Date.now(), updatedAt: Date.now() };
        const offer = { gives: [], asks: [], escrowEndsAt: null, movedTo: {}, ...draft, id, state, ...dates };
        this.offers.push(offer);
        return offer;
    }

    offersOf(steamId: string): NetworkOffer[] {
        return this.offers.filter(({ from, to }) => from === steamId || to === steamId);
    }

    sentBy(steamId: string): NetworkOffer[] {
        return this.offers.filter(({ from }) => from === steamId);
    }

    itemsOf(steamId: string): SteamLibraryItem[] {
        return this.accounts.get(steamId)?.items ?? [];
    }

    shownTo(steamId: string, contextId: number): SteamLibraryItem[] {
        return this.itemsOf(steamId).filter(
            ({ assetid, contextid }) =>
                Number(contextid) === contextId && !(this.hidesArrivals && this.arrivals.has(String(assetid))),
        );
    }

    accept(offer: NetworkOffer): void {
        offer.movedTo = {
            [offer.to]: this.move(offer.gives, offer.from, offer.to),
            [offer.from]: this.move(offer.asks, offer.to, offer.from),
        };
        this.settle(offer, STEAM_OFFER_STATE.ACCEPTED);
    }

    settle(offer: NetworkOffer, state: SteamOfferState): void {
        Object.assign(offer, { state, updatedAt: Date.now() });
    }

    confirm(steamId: string, offerId: string): void {
        const waiting = this.sentBy(steamId).find(
            ({ id, state }) => id === offerId && state === STEAM_OFFER_STATE.CREATED_NEEDS_CONFIRMATION,
        );
        if (!waiting) throw steamNoConfirmation(offerId);
        if (!this.ownsAll(steamId, waiting.gives)) throw steamConfirmationRefused();
        this.settle(waiting, STEAM_OFFER_STATE.ACTIVE);
    }

    static steamIdIn(tradeUrl: string): string {
        const partner = Number(new URL(tradeUrl).searchParams.get("partner"));
        return SteamID.fromIndividualAccountID(partner).getSteamID64();
    }

    private ownsAll(steamId: string, items: SteamLibraryItem[]): boolean {
        const owned = this.itemsOf(steamId).map(({ assetid }) => String(assetid));
        return items.every(({ assetid }) => owned.includes(String(assetid)));
    }

    private move(items: SteamLibraryItem[], from: string, to: string): SteamLibraryTradedItem[] {
        const moved = items.map(({ assetid }) => String(assetid));
        const giver = this.accounts.get(from);
        if (giver) giver.items = giver.items.filter(({ assetid }) => !moved.includes(String(assetid)));
        const renewed = items.map((item) => this.renewed(item));
        this.accounts.get(to)?.items.push(...renewed);
        return renewed.map(({ assetid, contextid }, index) => ({
            assetid: items[index].assetid,
            new_assetid: assetid,
            new_contextid: contextid,
        }));
    }

    private renewed(item: SteamLibraryItem): SteamLibraryItem {
        this.nextAssetId += 1;
        this.arrivals.add(String(this.nextAssetId));
        return { ...item, assetid: String(this.nextAssetId) };
    }
}
