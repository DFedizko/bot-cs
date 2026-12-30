import { EventEmitter } from "node:events";
import SteamID from "steamid";
import type {
    SteamLibraries,
    SteamLibraryAcceptStatus,
    SteamLibraryClient,
    SteamLibraryCommunity,
    SteamLibraryError,
    SteamLibraryItem,
    SteamLibraryManager,
    SteamLibraryOffer,
    SteamLibraryPartner,
    SteamLibrarySendStatus,
    SteamExchangeCallback,
    SteamOffersCallback,
} from "@/contexts/delivery/external/steam/steam-libraries";
import { STEAM_OFFER_STATE } from "@/contexts/delivery/infrastructure/steam/steam-trade-offer";
import { SELLER_STEAM_ID } from "@/contexts/delivery/domain/__builders__/delivery.builder";
import { OFFER_ID } from "@/contexts/delivery/domain/__builders__/received-offer.builder";
import { steamEconItem } from "./__mocks__/steam-trade-offer.mock";

export const RATE_LIMITED_ERROR = "HTTP error 429";

const NO_TRADE_ID = "No trade ID; unable to get trade details";
const BOT_STEAM_ID = "76561195000000042";
const SESSION_ID = "session";
const WEB_COOKIES = ["sessionid=session"];
const WEB_TOKEN = "fake.web.token";

export type SteamLibraryScenario = {
    offersNeverAnswer?: boolean;
    offersFailWith?: string;
};

export type FakeOfferProps = {
    id?: string;
    created?: Date | null;
    escrowEnds?: Date | null;
    state?: number;
    item?: SteamLibraryItem;
};

export class FakeSteamLibraryOffer implements SteamLibraryOffer {
    readonly id: string;
    readonly partner: SteamLibraryPartner = { getSteamID64: () => SELLER_STEAM_ID };
    readonly message = "";
    readonly itemsToGive: SteamLibraryItem[] = [];
    readonly itemsToReceive: SteamLibraryItem[];
    readonly isOurOffer = false;
    readonly created: Date | null;
    readonly updated = null;
    readonly escrowEnds: Date | null;
    state: number;
    acceptCalls = 0;
    userDetailsCalls = 0;

    constructor(props: FakeOfferProps = {}) {
        this.id = props.id ?? OFFER_ID;
        this.created = props.created ?? null;
        this.escrowEnds = props.escrowEnds ?? null;
        this.itemsToReceive = [props.item ?? steamEconItem()];
        this.state = props.state ?? STEAM_OFFER_STATE.ACTIVE;
    }

    isGlitched(): boolean {
        return false;
    }

    addMyItem(): boolean {
        return false;
    }

    send(callback: (error: SteamLibraryError, status: SteamLibrarySendStatus) => void): void {
        callback(new Error("not sent"), "pending");
    }

    accept(_skip: boolean, callback: (error: SteamLibraryError, status: SteamLibraryAcceptStatus) => void): void {
        this.acceptCalls += 1;
        this.state = STEAM_OFFER_STATE.ACCEPTED;
        callback(null, "accepted");
    }

    decline(callback: (error: SteamLibraryError) => void): void {
        this.state = STEAM_OFFER_STATE.DECLINED;
        callback(null);
    }

    getExchangeDetails(callback: SteamExchangeCallback): void {
        callback(new Error(NO_TRADE_ID), 0, new Date(0), [], []);
    }

    getUserDetails(callback: (error: SteamLibraryError) => void): void {
        this.userDetailsCalls += 1;
        callback(new Error(RATE_LIMITED_ERROR));
    }
}

export class FakeSteamClient extends EventEmitter implements SteamLibraryClient {
    steamID: SteamID | null = null;

    constructor(
        private readonly steamId = BOT_STEAM_ID,
        private readonly refusal: () => Error | undefined = () => undefined,
    ) {
        super();
    }

    logOn(): void {
        queueMicrotask(() => this.answerLogOn());
    }

    logOff(): void {
        this.steamID = null;
    }

    webLogOn(): void {
        queueMicrotask(() => this.emit("webSession", SESSION_ID, this.cookies()));
    }

    private answerLogOn(): void {
        const error = this.refusal();
        if (error) return void this.emit("error", error);
        this.steamID = new SteamID(this.steamId);
        this.webLogOn();
    }

    private cookies(): string[] {
        const login = encodeURIComponent(`${this.steamId}||${WEB_TOKEN}`);
        return [...WEB_COOKIES, `steamLoginSecure=${login}`];
    }
}

class FakeSteamCommunity implements SteamLibraryCommunity {
    setCookies(): void {}

    acceptConfirmationForObject(_secret: string, _id: string, callback: (error: SteamLibraryError) => void): void {
        callback(null);
    }
}

class FakeSteamManager extends EventEmitter implements SteamLibraryManager {
    getOffersCalls = 0;

    constructor(
        private readonly offers: FakeSteamLibraryOffer[],
        private readonly scenario: SteamLibraryScenario,
    ) {
        super();
    }

    setCookies(_cookies: string[], callback: (error: SteamLibraryError) => void): void {
        callback(null);
    }

    getOffers(_filter: number, ...rest: [SteamOffersCallback] | [Date | null, SteamOffersCallback]): void {
        this.getOffersCalls += 1;
        if (this.scenario.offersNeverAnswer) return;
        const callback = rest[rest.length - 1] as SteamOffersCallback;
        if (this.scenario.offersFailWith) return callback(new Error(this.scenario.offersFailWith), [], []);
        callback(null, [], this.activeOffers());
    }

    getOffer(id: string, callback: (error: SteamLibraryError, offer: SteamLibraryOffer) => void): void {
        const offer = this.offers.find((candidate) => candidate.id === id);
        if (!offer) return callback(new Error(`No offer #${id}`), new FakeSteamLibraryOffer());
        callback(null, offer);
    }

    getInventoryContents(
        _appid: number,
        _contextid: number,
        _tradableOnly: boolean,
        callback: (error: SteamLibraryError, inventory: SteamLibraryItem[]) => void,
    ): void {
        callback(null, []);
    }

    createOffer(): SteamLibraryOffer {
        return new FakeSteamLibraryOffer();
    }

    private activeOffers(): FakeSteamLibraryOffer[] {
        return this.offers.filter((offer) => offer.state === STEAM_OFFER_STATE.ACTIVE);
    }
}

export class SteamLibrariesFakeAdapter implements SteamLibraries {
    readonly client = new FakeSteamClient();
    readonly community = new FakeSteamCommunity();
    readonly manager: FakeSteamManager;

    constructor(
        readonly offers: FakeSteamLibraryOffer[] = [new FakeSteamLibraryOffer()],
        scenario: SteamLibraryScenario = {},
    ) {
        this.manager = new FakeSteamManager(offers, scenario);
    }
}
