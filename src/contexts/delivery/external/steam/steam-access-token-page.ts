import type { SteamWebAccessToken } from "../../infrastructure/steam/steam-access-token-reader";
import { SteamTradeError } from "../../infrastructure/steam/errors/steam-trade.error";

export type AsyncConfigPage = { success?: number; data?: { webapi_token?: string } };

export const ASYNC_CONFIG_URL = "https://steamcommunity.com/pointssummary/ajaxgetasyncconfig";
const STEAM_SUCCESS = 1;
const NO_ACCESS_TOKEN = "Steam gave no web access token";

export const readWebAccessToken = (page: AsyncConfigPage | undefined, steamId?: string): SteamWebAccessToken => {
    const accessToken = page?.success === STEAM_SUCCESS ? page.data?.webapi_token : undefined;
    if (!steamId || !accessToken) throw new SteamTradeError(NO_ACCESS_TOKEN);
    return { steamId, accessToken };
};
