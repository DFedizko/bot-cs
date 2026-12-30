import { EventEmitter } from "node:events";
import type {
    SteamLibraries,
    SteamLibraryError,
    SteamLibraryItem,
    SteamLibraryManager,
    SteamLibraryOffer,
    SteamOffersCallback,
} from "@/contexts/delivery/external/steam/steam-libraries";
import { STEAM_OFFER_STATE } from "@/contexts/delivery/infrastructure/steam/steam-trade-offer";
import { FakeSteamClient } from "../steam-libraries.fake-adapter";
import { SteamNetworkFake, type NetworkOffer } from "./steam-network.fake";
import { SteamNetworkOfferFake } from "./steam-network-offer.fake";
import { steamOfferNotFound } from "./__mocks__/steam-errors.mock";

type Callback<T> = (error: SteamLibraryError, result: T) => void;

const LOGIN = "login";
const NO_CHANGE = (error: Error): Error => error;

export class SteamNetworkLibrariesFake implements SteamLibraries {
    readonly client: FakeSteamClient;
    readonly community: SteamLibraries["community"];
    readonly manager: SteamLibraryManager;
    private unplugged = false;

    constructor(
        readonly network: SteamNetworkFake,
        readonly steamId: string,
    ) {
        this.client = new FakeSteamClient(steamId, () => this.loginRefusal());
        this.manager = new SteamNetworkManagerFake(this);
        this.community = {
            setCookies: () => {},
            acceptConfirmationForObject: (_secret, id, callback) =>
                this.answer("confirm", () => network.confirm(steamId, id), callback),
        };
    }

    unplug(): void {
        this.unplugged = true;
    }

    answer<T>(step: string, act: () => T, callback: Callback<T>, lostReply = NO_CHANGE): void {
        if (this.unplugged) return;
        this.network.calls.push(step);
        const failed = (error: unknown) => callback(error as Error, undefined as T);
        queueMicrotask(() => {
            try {
                this.network.failures.beforeActing(step);
            } catch (error) {
                return failed(error);
            }
            this.finish(step, act, callback, (error) => failed(lostReply(error)));
        });
    }

    private finish<T>(step: string, act: () => T, callback: Callback<T>, lost: (error: Error) => void): void {
        let result: T;
        try {
            result = act();
        } catch (error) {
            return callback(error as Error, undefined as T);
        }
        try {
            this.network.failures.afterActing(step);
        } catch (error) {
            return lost(error as Error);
        }
        callback(null, result);
    }

    private loginRefusal(): Error | undefined {
        this.network.calls.push(LOGIN);
        try {
            this.network.failures.beforeActing(LOGIN);
        } catch (error) {
            return error as Error;
        }
    }
}

class SteamNetworkManagerFake extends EventEmitter implements SteamLibraryManager {
    constructor(private readonly libraries: SteamNetworkLibrariesFake) {
        super();
    }

    setCookies(_cookies: string[], callback: (error: SteamLibraryError) => void): void {
        callback(null);
    }

    getOffers(_filter: number, ...rest: [SteamOffersCallback] | [Date | null, SteamOffersCallback]): void {
        const callback = rest[rest.length - 1] as SteamOffersCallback;
        const since = rest.length > 1 ? (rest[0] as Date | null) : null;
        this.libraries.answer(
            "getOffers",
            () => this.offersSince(since),
            (error, offers) => {
                if (error) return callback(error, [], []);
                const sent = offers.filter(({ isOurOffer }) => isOurOffer);
                callback(
                    null,
                    sent,
                    offers.filter(({ isOurOffer }) => !isOurOffer),
                );
            },
        );
    }

    getOffer(id: string, callback: (error: SteamLibraryError, offer: SteamLibraryOffer) => void): void {
        this.libraries.answer("getOffer", () => this.offerWith(id), callback);
    }

    getInventoryContents(
        _appid: number,
        contextid: number,
        _tradableOnly: boolean,
        callback: (error: SteamLibraryError, inventory: SteamLibraryItem[]) => void,
    ): void {
        const { network, steamId } = this.libraries;
        this.libraries.answer("getInventoryContents", () => network.shownTo(steamId, contextid), callback);
    }

    createOffer(tradeUrl: string): SteamLibraryOffer {
        return new SteamNetworkOfferFake(this.libraries, SteamNetworkFake.steamIdIn(tradeUrl));
    }

    private offersSince(since: Date | null): SteamLibraryOffer[] {
        return this.knownOffers()
            .filter((offer) => this.isListed(offer, since))
            .map((offer) => this.asLibraryOffer(offer));
    }

    private isListed({ state, updatedAt }: NetworkOffer, since: Date | null): boolean {
        const open: number[] = [STEAM_OFFER_STATE.ACTIVE, STEAM_OFFER_STATE.CREATED_NEEDS_CONFIRMATION];
        return open.includes(state) || (since !== null && updatedAt >= since.getTime());
    }

    private offerWith(id: string): SteamLibraryOffer {
        const offer = this.knownOffers().find((known) => known.id === id);
        if (!offer) throw steamOfferNotFound();
        return this.asLibraryOffer(offer);
    }

    private knownOffers(): NetworkOffer[] {
        return this.libraries.network.offersOf(this.libraries.steamId);
    }

    private asLibraryOffer(offer: NetworkOffer): SteamLibraryOffer {
        const partner = offer.from === this.libraries.steamId ? offer.to : offer.from;
        return new SteamNetworkOfferFake(this.libraries, partner, offer);
    }
}
