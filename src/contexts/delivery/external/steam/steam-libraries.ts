import type SteamID from "steamid";
import type { SteamAssetProperty } from "../../infrastructure/steam/steam-asset-property";

export type SteamLibraryError = Error | null;

export type SteamLibraryAcceptStatus = "pending" | "accepted" | "escrow";

export type SteamLibrarySendStatus = "pending" | "sent";

export interface SteamLibraryItem {
    assetid: number | string;
    appid: number | string;
    contextid: number | string;
    classid: number | string;
    instanceid: number | string;
    amount: number;
    name: string;
    market_hash_name: string;
    commodity?: boolean;
    asset_properties?: SteamAssetProperty[];
}

export interface SteamLibraryTradedItem {
    assetid: number | string;
    new_assetid?: number | string;
    new_contextid?: number | string;
}

export type SteamExchangeCallback = (
    error: SteamLibraryError,
    status: unknown,
    tradeInitTime: Date,
    received: SteamLibraryTradedItem[],
    sent: SteamLibraryTradedItem[],
) => void;

export interface SteamLibraryPartner {
    getSteamID64(): string;
}

export interface SteamLibraryOffer {
    readonly id?: string;
    readonly partner: SteamLibraryPartner;
    readonly state: number;
    readonly message: string;
    readonly itemsToGive: SteamLibraryItem[];
    readonly itemsToReceive: SteamLibraryItem[];
    readonly isOurOffer: boolean;
    readonly created: Date | null;
    readonly updated: Date | null;
    readonly escrowEnds: Date | null;
    isGlitched(): boolean;
    addMyItem(item: SteamLibraryItem): boolean;
    send(callback: (error: SteamLibraryError, status: SteamLibrarySendStatus) => void): void;
    accept(
        skipStateUpdate: boolean,
        callback: (error: SteamLibraryError, status: SteamLibraryAcceptStatus) => void,
    ): void;
    getExchangeDetails(callback: SteamExchangeCallback): void;
    decline(callback: (error: SteamLibraryError) => void): void;
}

export type SteamOffersCallback = (
    error: SteamLibraryError,
    sent: SteamLibraryOffer[],
    received: SteamLibraryOffer[],
) => void;

export interface SteamLibraryManager {
    on(event: "sessionExpired", listener: (error: Error) => void): unknown;
    setCookies(cookies: string[], callback: (error: SteamLibraryError) => void): void;
    getOffers(filter: number, callback: SteamOffersCallback): void;
    getOffers(filter: number, historicalCutoff: Date | null, callback: SteamOffersCallback): void;
    getOffer(id: string, callback: (error: SteamLibraryError, offer: SteamLibraryOffer) => void): void;
    getInventoryContents(
        appid: number,
        contextid: number,
        tradableOnly: boolean,
        callback: (error: SteamLibraryError, inventory: SteamLibraryItem[]) => void,
    ): void;
    createOffer(partner: string): SteamLibraryOffer;
}

export interface SteamLibraryCommunity {
    setCookies(cookies: string[]): void;
    acceptConfirmationForObject(
        identitySecret: string,
        objectId: string,
        callback: (error: SteamLibraryError) => void,
    ): void;
}

export type SteamLogOnDetails = { accountName: string; password: string; twoFactorCode: string };

export interface SteamLibraryClient {
    readonly steamID: SteamID | null;
    on(event: "error", listener: (error: Error) => void): unknown;
    on(event: "steamGuard" | "disconnected", listener: () => void): unknown;
    once(event: "webSession", listener: (sessionId: string, cookies: string[]) => void): unknown;
    removeListener(event: "webSession", listener: (sessionId: string, cookies: string[]) => void): unknown;
    logOn(details: SteamLogOnDetails): void;
    logOff(): void;
    webLogOn(): void;
}

export type SteamLibraries = {
    client: SteamLibraryClient;
    community: SteamLibraryCommunity;
    manager: SteamLibraryManager;
};
