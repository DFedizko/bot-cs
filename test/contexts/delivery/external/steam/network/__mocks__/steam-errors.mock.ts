// Messages, eresult and cause as steam-tradeoffer-manager (lib/helpers.js, lib/index.js, lib/classes/TradeOffer.js),
// steamcommunity (components/http.js, components/confirmations.js) and steam-user build them, read 2026-12-25.
import SteamUser from "steam-user";

type SteamErrorDetails = { eresult?: number; cause?: string };

const SESSION_REFUSED = "Not Logged In";

const steamError = (message: string, details: SteamErrorDetails = {}): Error =>
    Object.assign(new Error(message), details);

export const STEAM_TEXTS = {
    tradeBan: "You cannot trade with buyer because they have a trade ban.",
    newDevice:
        "You have logged in from a new device. In order to protect the items in your inventory, you will be unable to trade from this device for 7 days.",
    targetCannotTrade: "buyer is not available to trade. More information will be shown to buyer if they invite you.",
    offerLimit: "You have sent too many trade offers, or have too many outstanding trade offers with buyer.",
    itemServer:
        "We were unable to contact the game's item server. The game's item server may be down or Steam may be experiencing temporary connectivity issues.",
} as const;

export const steamRateLimited = () => steamError("HTTP error 429");
export const steamNoTradeId = () => steamError("No trade ID; unable to get trade details");
export const steamNotLoggedIn = () => steamError(SESSION_REFUSED);
export const steamTradeBan = () => steamError(STEAM_TEXTS.tradeBan, { cause: "TradeBan" });
export const steamNewDevice = () => steamError(STEAM_TEXTS.newDevice, { cause: "NewDevice" });
export const steamTargetCannotTrade = () => steamError(STEAM_TEXTS.targetCannotTrade, { cause: "TargetCannotTrade" });
export const steamOfferLimit = () =>
    steamError(STEAM_TEXTS.offerLimit, { cause: "OfferLimitExceeded", eresult: SteamUser.EResult.LimitExceeded });
export const steamItemServerDown = () =>
    steamError(STEAM_TEXTS.itemServer, {
        cause: "ItemServerUnavailable",
        eresult: SteamUser.EResult.ServiceUnavailable,
    });
export const steamOfferNotActive = (offerId: string) =>
    steamError(`Offer #${offerId} is not active, so it may not be accepted`);
export const steamOfferUnavailable = (offerId: string) =>
    steamError(`Offer #${offerId} is not active, so it may not be cancelled or declined`);
export const steamStateUnread = (reason: string) => steamError(`Cannot load new trade data: ${reason}`);
export const steamOfferNotFound = () => steamError("No matching offer found");
export const steamNoConfirmation = (offerId: string) => steamError(`Could not find confirmation for object ${offerId}`);
export const steamConfirmationRefused = () => steamError("Could not act on confirmation");
export const steamNoConnection = () => steamError("NoConnection", { eresult: SteamUser.EResult.NoConnection });
export const steamNoInternet = () =>
    Object.assign(steamError("getaddrinfo ENOTFOUND steamcommunity.com"), { code: "ENOTFOUND" });
export const steamSocketClosed = () => Object.assign(steamError("socket hang up"), { code: "ECONNRESET" });
