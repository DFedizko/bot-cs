import type { SteamWebAccessToken } from "../../infrastructure/steam/steam-access-token-reader";
import { SteamTradeError } from "../../infrastructure/steam/errors/steam-trade.error";

type AsyncConfigPage = { success?: number; data?: { webapi_token?: string } };

export const ASYNC_CONFIG_REQUEST = {
    uri: "https://store.steampowered.com/pointssummary/ajaxgetasyncconfig",
    json: true,
    followRedirect: false,
} as const;
const STEAM_SUCCESS = 1;
const NO_ACCESS_TOKEN = "Steam gave no web access token";

const parsePage = (body: unknown): AsyncConfigPage | undefined => {
    if (typeof body !== "string") return body as AsyncConfigPage | undefined;
    try {
        return JSON.parse(body) as AsyncConfigPage;
    } catch {
        return undefined;
    }
};

export const readWebAccessToken = (body: unknown, steamId?: string): SteamWebAccessToken => {
    const page = parsePage(body);
    const accessToken = page?.success === STEAM_SUCCESS ? page.data?.webapi_token : undefined;
    if (!steamId || typeof accessToken !== "string" || !accessToken) throw new SteamTradeError(NO_ACCESS_TOKEN);
    return { steamId, accessToken };
};
