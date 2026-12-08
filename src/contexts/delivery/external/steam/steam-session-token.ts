import type { SteamWebAccessToken } from "../../infrastructure/steam/steam-access-token-reader";
import { SteamTradeError } from "../../infrastructure/steam/errors/steam-trade.error";

const LOGIN_COOKIE = "steamLoginSecure=";
const ATTRIBUTE_SEPARATOR = ";";
const VALUE_SEPARATOR = "||";
const JWT_PARTS = 3;
const NO_ACCESS_TOKEN = "Steam gave no web access token for the logged in account";

const loginCookieValue = (cookies: readonly string[]): string => {
    const cookie = cookies.find((candidate) => candidate.startsWith(LOGIN_COOKIE)) ?? LOGIN_COOKIE;
    return decodeURIComponent(cookie.slice(LOGIN_COOKIE.length).split(ATTRIBUTE_SEPARATOR)[0]);
};

export const readSessionAccessToken = (cookies: readonly string[], steamId?: string): SteamWebAccessToken => {
    const [cookieSteamId, accessToken = ""] = loginCookieValue(cookies).split(VALUE_SEPARATOR);
    const isJwt = accessToken.split(".").length === JWT_PARTS;
    if (!steamId || cookieSteamId !== steamId || !isJwt) throw new SteamTradeError(NO_ACCESS_TOKEN);
    return { steamId, accessToken };
};
